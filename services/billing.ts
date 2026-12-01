import { createServiceClient } from "@/lib/supabase/server";
import { createPixPayment, MpError } from "@/lib/mercadopago";
import { AbacateError, createAbacatePix, stripDataUrl, toE164BR } from "@/lib/abacatepay";

export class BillingError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

const PIX_VALIDITY_MS = 60 * 60 * 1000; // 1 hora

function currentMonthSP() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).format(new Date());
}

export type PixCharge = {
  paymentId: string; amountCents: number; status: string; expiresAt: string | null;
  qrCode: string | null; qrBase64: string | null;
};

const toCharge = (p: any): PixCharge => ({
  paymentId: p.id, amountCents: p.amount_cents, status: p.status, expiresAt: p.expires_at,
  qrCode: p.pix_qr_code, qrBase64: p.pix_qr_base64,
});

export async function startMonthlyPix(userId: string, email: string): Promise<PixCharge> {
  const db = createServiceClient();

  const { data: member } = await db.from("members")
    .select("id,status,membership_plans(amount_cents,name)").eq("user_id", userId).single();
  const { data: profile } = await db.from("profiles").select("full_name,cpf,phone").eq("id", userId).single();
  if (!member || !profile) throw new BillingError("Cadastro de sócio não encontrado.", 404);
  if (member.status === "suspended") throw new BillingError("Sua associação está suspensa. Fale com a diretoria.", 403);
  const plan: any = Array.isArray(member.membership_plans) ? member.membership_plans[0] : member.membership_plans;
  if (!plan) throw new BillingError("Plano de sócio não encontrado. Fale com a diretoria.", 409);

  // Valor SEMPRE vem do plano no banco, nunca do navegador
  const ym = currentMonthSP();
  const reference_month = `${ym}-01`;
  let { data: invoice } = await db.from("monthly_invoices").select("*").eq("member_id", member.id).eq("reference_month", reference_month).maybeSingle();
  if (!invoice) {
    const ins = await db.from("monthly_invoices").insert({
      member_id: member.id, reference_month, amount_cents: plan.amount_cents, due_date: `${ym}-10`,
    }).select("*").single();
    if (ins.error) {
      const again = await db.from("monthly_invoices").select("*").eq("member_id", member.id).eq("reference_month", reference_month).single();
      invoice = again.data;
    } else invoice = ins.data;
  }
  if (!invoice) throw new BillingError("Não foi possível abrir a mensalidade. Tente de novo.", 500);
  if (invoice.status === "approved") throw new BillingError("A mensalidade deste mês já está paga.", 409);

  // Reaproveita cobrança pendente ainda válida (evita duplicar ao clicar duas vezes)
  const { data: pendings } = await db.from("payments").select("*").eq("invoice_id", invoice.id).eq("status", "pending").order("created_at", { ascending: false });
  for (const p of pendings ?? []) {
    const expired = p.expires_at && new Date(p.expires_at) < new Date();
    if (expired) { await db.from("payments").update({ status: "expired" }).eq("id", p.id).eq("status", "pending"); continue; }
    if (p.pix_qr_code) return toCharge(p);
    if (Date.now() - new Date(p.created_at).getTime() < 2 * 60_000)
      throw new BillingError("Estamos gerando sua cobrança. Aguarde alguns segundos e tente de novo.", 409);
    await db.from("payments").update({ status: "cancelled" }).eq("id", p.id).eq("status", "pending");
  }

  const { count } = await db.from("payments").select("id", { count: "exact", head: true }).eq("invoice_id", invoice.id);
  const idempotencyKey = `pix-${invoice.id}-${(count ?? 0) + 1}`;
  const expiresAt = new Date(Date.now() + PIX_VALIDITY_MS);

  const provider = process.env.PAYMENT_PROVIDER === "abacatepay" ? "abacatepay" : "mercadopago";

  // Registra ANTES de chamar o provedor; a chave única barra requisições simultâneas
  const row = await db.from("payments").insert({
    invoice_id: invoice.id, member_id: member.id, amount_cents: invoice.amount_cents,
    idempotency_key: idempotencyKey, provider, status: "pending", expires_at: expiresAt.toISOString(),
  }).select("*").single();
  if (row.error || !row.data) {
    if (row.error?.code === "23505") throw new BillingError("Estamos gerando sua cobrança. Aguarde alguns segundos e tente de novo.", 409);
    throw new BillingError("Não foi possível criar a cobrança. Tente de novo.", 500);
  }

  const [firstName, ...rest] = profile.full_name.trim().split(/\s+/);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  try {
    let providerId: string, qrCode: string, qrBase64: string | null, expires = expiresAt.toISOString();
    if (provider === "abacatepay") {
      const qr = await createAbacatePix({
        amountCents: invoice.amount_cents, expiresInSec: PIX_VALIDITY_MS / 1000,
        description: `Mensalidade Avacalhados ${ym}`, externalId: row.data.id,
        customer: { name: profile.full_name, cellphone: toE164BR(profile.phone), email, taxId: profile.cpf },
      });
      if (qr.amount !== invoice.amount_cents || !qr.brCode) throw new Error("Resposta do Abacate Pay inconsistente");
      providerId = qr.id; qrCode = qr.brCode; qrBase64 = stripDataUrl(qr.brCodeBase64) || null;
      if (qr.expiresAt) expires = qr.expiresAt;
    } else {
      const mp = await createPixPayment({
        amountCents: invoice.amount_cents,
        description: `Mensalidade A.E. Avacalhados ${ym}`,
        externalReference: row.data.id, // liga o pagamento do MP à nossa cobrança
        idempotencyKey, expiresAt,
        notificationUrl: appUrl.startsWith("https://") ? `${appUrl}/api/webhooks/mercadopago` : undefined,
        payer: { email, firstName, lastName: rest.join(" ") || firstName, cpf: profile.cpf },
      });
      const td = mp.point_of_interaction?.transaction_data;
      if (Math.round(mp.transaction_amount * 100) !== invoice.amount_cents || !td?.qr_code)
        throw new Error("Resposta do Mercado Pago inconsistente");
      providerId = String(mp.id); qrCode = td.qr_code; qrBase64 = td.qr_code_base64 ?? null;
    }
    const upd = await db.from("payments").update({
      mp_payment_id: providerId, pix_qr_code: qrCode, pix_qr_base64: qrBase64, expires_at: expires,
    }).eq("id", row.data.id).select("*").single();
    if (upd.error || !upd.data) throw new Error("Falha ao salvar a cobrança");
    return toCharge(upd.data);
  } catch (e) {
    await db.from("payments").update({ status: "cancelled" }).eq("id", row.data.id);
    if (e instanceof MpError || e instanceof AbacateError) console.error("Provedor de Pix recusou", provider, e.status, JSON.stringify(e.body));
    else console.error(e);
    throw new BillingError("Não foi possível gerar o Pix agora. Tente de novo em instantes.", 502);
  }
}
