import Link from "next/link";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { createServerSupabase } from "@/lib/supabase/server";
import { MemberCard } from "@/components/MemberCard";
import { AvatarUpload } from "@/components/AvatarUpload";
import { ClubFeed } from "@/components/ClubFeed";
import { PayMonthly } from "@/components/PayMonthly";
import { brl, dateBR, monthBR } from "@/lib/format";

const PAY_LABEL: Record<string, string> = { pending: "Aguardando", approved: "Pago", rejected: "Recusado", expired: "Expirado", cancelled: "Cancelado" };

export default async function Painel() {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: member }, { data: profile }, { data: isAdmin }, { data: plans }, { data: invoices }, { data: payments }] = await Promise.all([
    supabase.from("members").select("member_number,status,joined_at,card_token").eq("user_id", user.id).single(),
    supabase.from("profiles").select("full_name,avatar_url").eq("id", user.id).single(),
    supabase.rpc("is_admin"),
    supabase.from("membership_plans").select("amount_cents").eq("active", true).limit(1),
    supabase.from("monthly_invoices").select("id,reference_month,amount_cents,status").order("reference_month", { ascending: false }).limit(12),
    supabase.from("payments").select("id,amount_cents,status,created_at,approved_at").order("created_at", { ascending: false }).limit(10),
  ]);

  if (!member || !profile)
    return <main className="p-8">Não encontramos seu cadastro de sócio. Fale com a diretoria.</main>;

  let photoUrl: string | null = null;
  if (profile.avatar_url) {
    const { data } = await supabase.storage.from("avatars").createSignedUrl(profile.avatar_url, 3600);
    photoUrl = data?.signedUrl ?? null;
  }
  const currentMonth = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }).slice(0, 7) + "-01";
  const paidThisMonth = !!invoices?.find((i) => i.reference_month === currentMonth && i.status === "approved");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const qrDataUrl = await QRCode.toDataURL(`${appUrl}/admin/validar/${member.card_token}`, {
    margin: 1, width: 320, errorCorrectionLevel: "M", color: { dark: "#0f1a3d", light: "#ffffff" },
  });

  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 id="carteirinha" className="mb-5 scroll-mt-20 font-display text-4xl font-extrabold">Minha carteirinha</h1>
      <MemberCard name={profile.full_name} number={member.member_number} joinedAt={member.joined_at}
        status={member.status} photoUrl={photoUrl} qrDataUrl={qrDataUrl} />
      <AvatarUpload userId={user.id} hasPhoto={!!photoUrl} />
      {member.status !== "active" && (
        <p className="mt-6 rounded-xl bg-navy-800 p-4 text-sm ring-1 ring-white/10">
          Sua carteirinha fica ativa quando a mensalidade for confirmada pelo sistema.
        </p>
      )}
      {member.status !== "suspended" && plans?.[0] && !paidThisMonth && (
        <div className="mt-6"><PayMonthly amountCents={plans[0].amount_cents} /></div>
      )}
      {paidThisMonth && <p className="mt-6 rounded-xl bg-emerald-600 p-4 font-semibold">Mensalidade deste mês paga.</p>}
      <section id="historico" className="mt-8 scroll-mt-20" aria-labelledby="hist">
        <h2 id="hist" className="font-display text-2xl font-bold">Histórico de pagamentos</h2>
        {payments?.length ? (
          <ul className="mt-3 divide-y divide-white/10 rounded-xl bg-navy-800 ring-1 ring-white/10">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>{dateBR(p.approved_at ?? p.created_at)}</span>
                <span className="font-semibold">{brl(p.amount_cents)}</span>
                <span>{PAY_LABEL[p.status] ?? p.status}</span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-white/70">Nenhum pagamento ainda. Quando você pagar, ele aparece aqui.</p>}
        {invoices && invoices.length > 0 && (
          <p className="mt-3 text-xs text-white/60">Mensalidades abertas: {invoices.filter((i) => i.status !== "approved").map((i) => monthBR(i.reference_month)).join(", ") || "nenhuma"}.</p>
        )}
      </section>
      <ClubFeed />
      <div id="perfil" className="mt-8 flex scroll-mt-20 flex-wrap gap-3">
        {isAdmin && (
          <Link href="/admin" className="rounded-lg bg-white px-5 py-2 font-display text-lg font-bold text-navy-900">Painel da diretoria</Link>
        )}
        <form action="/auth/signout" method="post">
          <button className="rounded-lg border-2 border-white px-5 py-2 font-display text-lg font-bold hover:bg-white/10">Sair</button>
        </form>
      </div>
    </main>
  );
}
