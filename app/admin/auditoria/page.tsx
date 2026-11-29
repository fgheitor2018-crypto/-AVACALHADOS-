import { getRole, MANAGERS } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Restricted } from "@/components/admin/ui";

const LABEL: Record<string, string> = {
  payment_approved: "Pagamento confirmado", duplicate_payment: "Pagamento duplicado", payment_amount_mismatch: "Valor divergente (não ativado)",
  approved_payment_status_changed: "Estorno ou mudança em pagamento aprovado", member_status_changed: "Situação do sócio alterada",
  member_updated: "Dados do sócio alterados", member_created_manually: "Sócio cadastrado manualmente", overdue_refreshed: "Inadimplência atualizada",
  members_exported: "Lista de sócios exportada", report_exported: "Relatório financeiro exportado",
};

export default async function Auditoria() {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  const { data } = await createServerSupabase().from("audit_logs").select("id,action,entity_id,details,created_at").order("created_at", { ascending: false }).limit(100);
  return (
    <main>
      <h1 className="font-display text-4xl font-extrabold">Registro de ações</h1>
      <p className="mt-1 text-sm text-white/70">As 100 ações mais recentes.</p>
      <ul className="mt-4 divide-y divide-white/10 rounded-xl bg-navy-800 ring-1 ring-white/10">
        {(data ?? []).map((l) => (
          <li key={l.id} className="px-4 py-3 text-sm">
            <p className="font-semibold">{LABEL[l.action] ?? l.action}</p>
            <p className="text-white/60">{new Date(l.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
          </li>))}
        {!data?.length && <li className="p-6 text-center text-white/70">Nenhuma ação registrada ainda.</li>}
      </ul>
    </main>
  );
}
