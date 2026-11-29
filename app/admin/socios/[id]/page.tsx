import Link from "next/link";
import { getRole, MANAGERS, fmtCpf, one } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Flash, Restricted, STATUS_LABEL, btnCls, btnGhost, inputCls } from "@/components/admin/ui";
import { brl, dateBR } from "@/lib/format";
import { setMemberStatus, updateMember } from "../../actions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Perfil({ params, searchParams }: { params: { id: string }; searchParams: { ok?: string; erro?: string } }) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  if (!UUID.test(params.id)) return <p>Sócio não encontrado.</p>;
  const supabase = createServerSupabase();
  const { data: m } = await supabase.from("members")
    .select("id,member_number,status,joined_at,profiles(full_name,cpf,phone)").eq("id", params.id).maybeSingle();
  if (!m) return <p>Sócio não encontrado. <Link className="underline" href="/admin/socios">Voltar</Link></p>;
  const p = one<any>(m.profiles);
  const { data: pays } = await supabase.from("payments")
    .select("id,amount_cents,status,created_at,approved_at,is_duplicate,mp_payment_id").eq("member_id", m.id).order("created_at", { ascending: false }).limit(50);

  return (
    <main className="max-w-2xl">
      <Link href="/admin/socios" className="text-sm underline">‹ Todos os sócios</Link>
      <h1 className="mt-2 font-display text-4xl font-extrabold">{p?.full_name}</h1>
      <p className="text-white/80">Sócio nº {String(m.member_number).padStart(5, "0")} · {STATUS_LABEL[m.status]} · desde {dateBR(m.joined_at + "T12:00:00")}</p>
      <div className="mt-4"><Flash ok={searchParams.ok} erro={searchParams.erro} /></div>

      <section className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10" aria-labelledby="sit">
        <h2 id="sit" className="font-display text-2xl font-bold">Situação</h2>
        <form action={setMemberStatus} className="mt-2 flex flex-wrap gap-2">
          <input type="hidden" name="memberId" value={m.id} />
          <label htmlFor="status" className="sr-only">Nova situação</label>
          <select id="status" name="status" defaultValue={m.status} className={`${inputCls} max-w-[12rem]`}>
            {["active", "pending", "overdue", "suspended"].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <button className={btnGhost}>Salvar situação</button>
        </form>
      </section>

      <section className="mt-5 rounded-xl bg-navy-800 p-4 ring-1 ring-white/10" aria-labelledby="dados">
        <h2 id="dados" className="font-display text-2xl font-bold">Dados</h2>
        <form action={updateMember} className="mt-2 space-y-3">
          <input type="hidden" name="memberId" value={m.id} />
          <div><label htmlFor="name" className="mb-1 block text-sm font-semibold">Nome completo</label><input id="name" name="name" defaultValue={p?.full_name} required className={inputCls} /></div>
          <div><label htmlFor="cpf" className="mb-1 block text-sm font-semibold">CPF</label><input id="cpf" name="cpf" defaultValue={p ? fmtCpf(p.cpf) : ""} required className={inputCls} /></div>
          <div><label htmlFor="phone" className="mb-1 block text-sm font-semibold">Telefone</label><input id="phone" name="phone" defaultValue={p?.phone ?? ""} required className={inputCls} /></div>
          <button className={btnCls}>Salvar dados</button>
        </form>
      </section>

      <section className="mt-5" aria-labelledby="hist">
        <h2 id="hist" className="font-display text-2xl font-bold">Histórico de pagamentos</h2>
        {pays?.length ? (
          <ul className="mt-2 divide-y divide-white/10 rounded-xl bg-navy-800 ring-1 ring-white/10">
            {pays.map((x) => (
              <li key={x.id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
                <span>{dateBR(x.approved_at ?? x.created_at)}</span><span className="font-semibold">{brl(x.amount_cents)}</span>
                <span>{STATUS_LABEL[x.status]}{x.is_duplicate ? " (duplicado)" : ""}</span>
              </li>))}
          </ul>
        ) : <p className="mt-2 text-sm text-white/70">Este sócio ainda não tem pagamentos.</p>}
      </section>
    </main>
  );
}
