import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LABEL: Record<string, string> = { active: "Ativo", pending: "Pendente", overdue: "Inadimplente", suspended: "Suspenso" };

export default async function Resultado({ params }: { params: { token: string } }) {
  const supabase = createServerSupabase();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return <main className="p-8">Acesso restrito à diretoria.</main>;

  const { data } = UUID.test(params.token)
    ? await supabase.rpc("validate_member_card", { token: params.token })
    : { data: null };
  const m = data?.[0];
  const valid = m?.status === "active";

  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <div role="status" className={`rounded-2xl p-6 ${!m ? "bg-zinc-700" : valid ? "bg-emerald-600" : "bg-brand-red"}`}>
        <p className="font-display text-4xl font-extrabold">
          {!m ? "Carteirinha não encontrada" : valid ? "Carteirinha válida" : "Carteirinha não válida"}
        </p>
        {m && (
          <dl className="mt-4 space-y-1 text-lg">
            <div><dt className="inline font-semibold">Sócio: </dt><dd className="inline">{m.full_name}</dd></div>
            <div><dt className="inline font-semibold">Número: </dt><dd className="inline">{String(m.member_number).padStart(5, "0")}</dd></div>
            <div><dt className="inline font-semibold">Situação: </dt><dd className="inline">{LABEL[m.status]}</dd></div>
          </dl>
        )}
      </div>
      <Link href="/admin/validar" className="mt-5 block text-center underline">Validar outra carteirinha</Link>
    </main>
  );
}
