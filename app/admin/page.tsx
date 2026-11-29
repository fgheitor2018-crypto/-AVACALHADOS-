import { getRole, ALL_ROLES, MANAGERS, one } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Flash, Restricted, Stat, STATUS_LABEL, btnGhost } from "@/components/admin/ui";
import { refreshOverdue } from "./actions";
import { brl, dateBR, monthBR } from "@/lib/format";

export default async function Dashboard({ searchParams }: { searchParams: { ok?: string; erro?: string } }) {
  const me = await getRole();
  if (!me || !ALL_ROLES.includes(me.role)) return <Restricted />;
  const supabase = createServerSupabase();
  const { data: s } = await supabase.rpc("admin_dashboard");
  const { data: recent } = await supabase.from("payments")
    .select("id,amount_cents,status,created_at,approved_at,is_duplicate,members(member_number,profiles(full_name))")
    .order("created_at", { ascending: false }).limit(10);
  if (!s) return <p>Não foi possível carregar os números agora.</p>;

  const monthly: { month: string; cents: number }[] = s.monthly ?? [];
  const max = Math.max(1, ...monthly.map((m) => m.cents));

  return (
    <main>
      <h1 className="font-display text-4xl font-extrabold">Painel da diretoria</h1>
      <div className="mt-4"><Flash ok={searchParams.ok} erro={searchParams.erro} /></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Associados" value={s.members_total} />
        <Stat label="Sócios ativos" value={s.members_active} tone="green" />
        <Stat label="Inadimplentes" value={s.members_overdue} tone="red" />
        <Stat label="Novos (30 dias)" value={s.new_members_30d} />
        <Stat label="Recebido no mês" value={brl(s.received_month_cents)} tone="green" />
        <Stat label="Total recebido" value={brl(s.received_total_cents)} />
        <Stat label="Mensalidades pendentes (mês)" value={s.invoices_pending} />
        <Stat label="Pagamentos duplicados" value={s.duplicates} tone={s.duplicates > 0 ? "red" : undefined} />
      </div>

      <section className="mt-8" aria-labelledby="fat">
        <h2 id="fat" className="font-display text-2xl font-bold">Faturamento dos últimos 6 meses</h2>
        <div className="mt-3 flex h-48 items-end gap-3 rounded-xl bg-navy-800 p-4 ring-1 ring-white/10" role="img"
          aria-label={monthly.map((m) => `${monthBR(m.month + "-01")}: ${brl(m.cents)}`).join("; ")}>
          {monthly.map((m) => (
            <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs">
              <span>{brl(m.cents)}</span>
              <div className="w-full rounded-t bg-brand-red" style={{ height: `${Math.max(2, (m.cents / max) * 100)}%` }} />
              <span className="text-white/70">{m.month.slice(5)}/{m.month.slice(2, 4)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="mov">
        <h2 id="mov" className="font-display text-2xl font-bold">Últimas movimentações</h2>
        {recent?.length ? (
          <ul className="mt-3 divide-y divide-white/10 rounded-xl bg-navy-800 ring-1 ring-white/10">
            {recent.map((p: any) => {
              const m = one<any>(p.members); const pr = one<any>(m?.profiles);
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <span>{dateBR(p.approved_at ?? p.created_at)}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{pr?.full_name ?? "—"}</span>
                  <span>{brl(p.amount_cents)}</span>
                  <span>{STATUS_LABEL[p.status]}{p.is_duplicate ? " (duplicado)" : ""}</span>
                </li>
              );
            })}
          </ul>
        ) : <p className="mt-2 text-sm text-white/70">Nenhuma movimentação ainda.</p>}
      </section>

      {MANAGERS.includes(me.role) && (
        <form action={refreshOverdue} className="mt-8">
          <button className={btnGhost}>Atualizar inadimplência</button>
          <p className="mt-1 text-xs text-white/60">Marca como inadimplente quem está ativo e não pagou a mensalidade do mês até o dia 10.</p>
        </form>
      )}
    </main>
  );
}
