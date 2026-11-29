import Link from "next/link";
import { getRole, ALL_ROLES, monthRange, one } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Restricted, Stat, STATUS_LABEL, btnGhost, inputCls } from "@/components/admin/ui";
import { brl, dateBR } from "@/lib/format";

const STATUSES = ["pending", "approved", "rejected", "expired", "cancelled"];

export default async function Financeiro({ searchParams }: { searchParams: { mes?: string; status?: string } }) {
  const me = await getRole();
  if (!me || !ALL_ROLES.includes(me.role)) return <Restricted />;
  const supabase = createServerSupabase();
  const { mes, start, end } = monthRange(searchParams.mes);
  const status = STATUSES.includes(searchParams.status ?? "") ? searchParams.status! : "";

  let q = supabase.from("payments")
    .select("id,amount_cents,status,created_at,approved_at,expires_at,mp_payment_id,idempotency_key,is_duplicate,invoice_id,members(member_number,profiles(full_name))")
    .gte("created_at", start).lt("created_at", end).order("created_at", { ascending: false }).limit(300);
  if (status) q = q.eq("status", status);
  const [{ data: rows }, { data: overdue }] = await Promise.all([
    q,
    supabase.from("profiles").select("full_name,members!inner(member_number,status)").eq("members.status", "overdue").order("full_name").limit(100),
  ]);

  const sum = (s: string) => (rows ?? []).filter((r) => r.status === s).reduce((a, r) => a + r.amount_cents, 0);
  const dups = (rows ?? []).filter((r) => r.is_duplicate);

  return (
    <main>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-extrabold">Financeiro</h1>
        <Link href={`/admin/exportar/financeiro?mes=${mes}`} className={btnGhost}>Exportar relatório (CSV)</Link>
      </div>
      <form className="my-4 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="mes">Mês</label>
        <input id="mes" name="mes" type="month" defaultValue={mes} className={`${inputCls} max-w-[11rem]`} />
        <label className="sr-only" htmlFor="status">Situação</label>
        <select id="status" name="status" defaultValue={status} className={`${inputCls} max-w-[12rem]`}>
          <option value="">Todas as situações</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <button className={btnGhost}>Filtrar</button>
      </form>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Recebido no mês" value={brl(sum("approved"))} tone="green" />
        <Stat label="Aguardando pagamento" value={brl(sum("pending"))} />
        <Stat label="Cobranças no mês" value={rows?.length ?? 0} />
        <Stat label="Duplicados" value={dups.length} tone={dups.length ? "red" : undefined} />
      </div>

      <h2 className="mt-8 font-display text-2xl font-bold">Transações</h2>
      <div className="mt-2 overflow-x-auto rounded-xl ring-1 ring-white/10">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-navy-800 text-white/80"><tr><th className="p-3">Data</th><th className="p-3">Sócio</th><th className="p-3">Valor</th><th className="p-3">Situação</th><th className="p-3">Detalhes</th></tr></thead>
          <tbody className="divide-y divide-white/10 align-top">
            {(rows ?? []).map((r: any) => { const m = one<any>(r.members); const pr = one<any>(m?.profiles); return (
              <tr key={r.id}>
                <td className="p-3">{dateBR(r.approved_at ?? r.created_at)}</td>
                <td className="p-3">{pr?.full_name ?? "—"} {m && <span className="text-white/60">#{String(m.member_number).padStart(5, "0")}</span>}</td>
                <td className="p-3">{brl(r.amount_cents)}</td>
                <td className="p-3">{STATUS_LABEL[r.status]}{r.is_duplicate ? " · duplicado" : ""}</td>
                <td className="p-3"><details><summary className="cursor-pointer underline">Ver</summary>
                  <dl className="mt-2 space-y-1 break-all text-xs text-white/80">
                    <div>Transação Mercado Pago: {r.mp_payment_id ?? "—"}</div>
                    <div>Cobrança: {r.id}</div><div>Mensalidade: {r.invoice_id}</div>
                    <div>Criada: {new Date(r.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</div>
                    {r.expires_at && <div>Vence: {new Date(r.expires_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</div>}
                    <div>Chave de idempotência: {r.idempotency_key}</div>
                  </dl></details></td>
              </tr>); })}
            {!rows?.length && <tr><td colSpan={5} className="p-6 text-center text-white/70">Nenhuma transação neste período.</td></tr>}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 font-display text-2xl font-bold">Sócios inadimplentes</h2>
      {overdue?.length ? (
        <ul className="mt-2 divide-y divide-white/10 rounded-xl bg-navy-800 ring-1 ring-white/10">
          {overdue.map((p: any, i: number) => { const m = one<any>(p.members); return (
            <li key={i} className="px-4 py-3 text-sm">{p.full_name} <span className="text-white/60">#{String(m?.member_number).padStart(5, "0")}</span></li>); })}
        </ul>
      ) : <p className="mt-2 text-sm text-white/70">Nenhum sócio inadimplente.</p>}
    </main>
  );
}
