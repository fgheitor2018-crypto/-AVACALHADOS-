import Link from "next/link";
import { getRole, MANAGERS, maskCpf, one } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Restricted, STATUS_LABEL, btnCls, btnGhost, inputCls, Flash } from "@/components/admin/ui";
import { dateBR } from "@/lib/format";

const PAGE = 25;

export default async function Socios({ searchParams }: { searchParams: { q?: string; status?: string; p?: string; ok?: string; erro?: string } }) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  const supabase = createServerSupabase();
  const q = (searchParams.q ?? "").replace(/[%,()*]/g, " ").trim();
  const status = ["pending", "active", "overdue", "suspended"].includes(searchParams.status ?? "") ? searchParams.status! : "";
  const page = Math.max(1, Number(searchParams.p) || 1);

  let query = supabase.from("profiles")
    .select("id,full_name,cpf,phone,members!inner(id,member_number,status,joined_at)", { count: "exact" })
    .order("full_name").range((page - 1) * PAGE, page * PAGE - 1);
  if (q) { const digits = q.replace(/\D/g, ""); query = query.or(digits.length >= 3 ? `full_name.ilike.%${q}%,cpf.ilike.%${digits}%` : `full_name.ilike.%${q}%`); }
  if (status) query = query.eq("members.status", status);
  const { data, count } = await query;
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const href = (p: number) => `/admin/socios?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), p: String(p) })}`;

  return (
    <main>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-extrabold">Sócios</h1>
        <div className="flex gap-2">
          <Link href="/admin/exportar/socios" className={btnGhost}>Exportar CSV</Link>
          <Link href="/admin/socios/novo" className={btnCls}>Cadastrar sócio</Link>
        </div>
      </div>
      <div className="mt-4"><Flash ok={searchParams.ok} erro={searchParams.erro} /></div>
      <form className="mb-4 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="q">Buscar por nome ou CPF</label>
        <input id="q" name="q" defaultValue={q} placeholder="Buscar por nome ou CPF" className={`${inputCls} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Situação</label>
        <select id="status" name="status" defaultValue={status} className={`${inputCls} max-w-[12rem]`}>
          <option value="">Todas as situações</option>
          {Object.entries({ active: "Ativo", pending: "Pendente", overdue: "Inadimplente", suspended: "Suspenso" }).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className={btnGhost}>Filtrar</button>
      </form>
      <div className="overflow-x-auto rounded-xl ring-1 ring-white/10">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-navy-800 text-white/80"><tr><th className="p-3">Nº</th><th className="p-3">Nome</th><th className="p-3">CPF</th><th className="p-3">Situação</th><th className="p-3">Adesão</th></tr></thead>
          <tbody className="divide-y divide-white/10">
            {(data ?? []).map((p: any) => { const m = one<any>(p.members); return (
              <tr key={p.id} className="hover:bg-white/5">
                <td className="p-3">{String(m.member_number).padStart(5, "0")}</td>
                <td className="p-3"><Link className="font-semibold underline" href={`/admin/socios/${m.id}`}>{p.full_name}</Link></td>
                <td className="p-3">{maskCpf(p.cpf)}</td>
                <td className="p-3">{STATUS_LABEL[m.status]}</td>
                <td className="p-3">{dateBR(m.joined_at + "T12:00:00")}</td>
              </tr>); })}
            {!data?.length && <tr><td colSpan={5} className="p-6 text-center text-white/70">Nenhum sócio encontrado com esses filtros.</td></tr>}
          </tbody>
        </table>
      </div>
      <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Paginação">
        {page > 1 ? <Link className="underline" href={href(page - 1)}>‹ Anterior</Link> : <span />}
        <span>Página {page} de {pages} · {count ?? 0} sócios</span>
        {page < pages ? <Link className="underline" href={href(page + 1)}>Próxima ›</Link> : <span />}
      </nav>
    </main>
  );
}
