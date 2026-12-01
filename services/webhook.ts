import { createServiceClient } from "@/lib/supabase/server";
import { getPayment, MpError } from "@/lib/mercadopago";
import { mapMpStatus } from "@/lib/mpStatus";
import { checkAbacatePix, mapAbacateStatus } from "@/lib/abacatepay";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ANOMALIES = ["unknown_payment", "reference_mismatch", "amount_mismatch", "mp_not_found", "status_change_on_approved", "duplicate"];

// Confirma consultando o Mercado Pago diretamente. Nada do corpo da notificação é confiado além do id.
// Abacate Pay: consulta o status do QR direto na API. O valor foi conferido na criação da cobrança.
async function reconcileAbacate(db: ReturnType<typeof createServiceClient>, pay: any): Promise<string> {
  const remote = await checkAbacatePix(pay.mp_payment_id);
  const mapped = mapAbacateStatus(remote.status);
  if (mapped === "approved") {
    const { data, error } = await db.rpc("confirm_payment", { p_payment_id: pay.id });
    if (error) throw new Error(error.message);
    return String(data);
  }
  if (pay.status === "approved") {
    if (remote.status !== "PAID")
      await db.from("audit_logs").insert({ action: "approved_payment_status_changed", entity: "payments", entity_id: pay.id, details: { provider: "abacatepay", status: remote.status } });
    return remote.status !== "PAID" ? "status_change_on_approved" : "already_approved";
  }
  if (mapped === "expired" || mapped === "cancelled")
    await db.from("payments").update({ status: mapped }).eq("id", pay.id).eq("status", "pending");
  return mapped;
}

export async function processPaymentNotification(mpPaymentId: string): Promise<string> {
  const db = createServiceClient();
  const { data: known } = await db.from("payments").select("*").eq("mp_payment_id", mpPaymentId).maybeSingle();
  if (known?.provider === "abacatepay") return reconcileAbacate(db, known);

  let mp;
  try { mp = await getPayment(mpPaymentId); }
  catch (e) { if (e instanceof MpError && e.status === 404) return "mp_not_found"; throw e; }

  let { data: pay } = await db.from("payments").select("*").eq("mp_payment_id", String(mp.id)).maybeSingle();
  if (!pay && mp.external_reference && UUID.test(mp.external_reference)) {
    const r = await db.from("payments").select("*").eq("id", mp.external_reference).maybeSingle();
    pay = r.data;
  }
  if (!pay) return "unknown_payment";
  if (mp.external_reference !== pay.id) return "reference_mismatch";
  if (!pay.mp_payment_id) await db.from("payments").update({ mp_payment_id: String(mp.id) }).eq("id", pay.id);

  const mapped = mapMpStatus(mp.status, mp.status_detail);

  if (mapped === "approved") {
    if (Math.round(mp.transaction_amount * 100) !== pay.amount_cents) {
      await db.from("audit_logs").insert({
        action: "payment_amount_mismatch", entity: "payments", entity_id: pay.id,
        details: { mp_payment_id: String(mp.id), expected_cents: pay.amount_cents, received: mp.transaction_amount },
      });
      return "amount_mismatch";
    }
    const { data, error } = await db.rpc("confirm_payment", { p_payment_id: pay.id });
    if (error) throw new Error(error.message);
    return data === "duplicate" ? "duplicate" : String(data);
  }

  if (pay.status === "approved") {
    // Nunca rebaixa um pagamento aprovado automaticamente (estorno/chargeback): sinaliza para análise
    if (mp.status !== "approved")
      await db.from("audit_logs").insert({
        action: "approved_payment_status_changed", entity: "payments", entity_id: pay.id,
        details: { mp_payment_id: String(mp.id), mp_status: mp.status, mp_status_detail: mp.status_detail },
      });
    return mp.status !== "approved" ? "status_change_on_approved" : "already_approved";
  }

  if (mapped === "rejected" || mapped === "cancelled" || mapped === "expired")
    await db.from("payments").update({ status: mapped }).eq("id", pay.id).eq("status", "pending");
  return mapped;
}
