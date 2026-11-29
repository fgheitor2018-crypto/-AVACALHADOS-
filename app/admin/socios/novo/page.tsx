import { getRole, MANAGERS } from "@/lib/admin";
import { Flash, Restricted, btnCls, inputCls } from "@/components/admin/ui";
import { createMember } from "../../actions";

export default async function Novo({ searchParams }: { searchParams: { erro?: string } }) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  const f = (id: string, label: string, extra: object = {}) => (
    <div><label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label><input id={id} name={id} required className={inputCls} {...extra} /></div>
  );
  return (
    <main className="max-w-md">
      <h1 className="font-display text-4xl font-extrabold">Cadastrar sócio</h1>
      <p className="mt-1 text-white/75">O sócio recebe um e-mail para criar a própria senha.</p>
      <div className="mt-4"><Flash erro={searchParams.erro} /></div>
      <form action={createMember} className="space-y-4">
        {f("name", "Nome completo", { autoComplete: "off" })}
        {f("cpf", "CPF", { inputMode: "numeric", autoComplete: "off" })}
        {f("phone", "Telefone com DDD", { type: "tel", autoComplete: "off" })}
        {f("email", "E-mail", { type: "email", autoComplete: "off" })}
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="active" className="mt-1" />
          <span>Já cadastrar como ativo (use só se a mensalidade foi acertada com a diretoria). A ação fica no registro.</span></label>
        <button className={btnCls}>Cadastrar sócio</button>
      </form>
    </main>
  );
}
