import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Validar({ searchParams }: { searchParams: { codigo?: string } }) {
  const supabase = createServerSupabase();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return <main className="p-8">Acesso restrito à diretoria.</main>;
  const raw = searchParams.codigo?.trim().split("/").pop() ?? "";
  if (UUID.test(raw)) redirect(`/admin/validar/${raw.toLowerCase()}`);
  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <h1 className="font-display text-4xl font-extrabold">Validar carteirinha</h1>
      <p className="mt-2 text-white/80">Leia o QR Code com a câmera do celular. Se preferir, cole o código aqui.</p>
      <form className="mt-5 space-y-3">
        <label htmlFor="codigo" className="block text-sm font-semibold">Código da carteirinha</label>
        <input id="codigo" name="codigo" className="w-full rounded-lg border border-white/25 bg-navy-900 px-3 py-3" required />
        {searchParams.codigo && <p role="alert" className="text-sm">Código inválido. Confira e tente de novo.</p>}
        <button className="w-full rounded-lg bg-brand-red px-5 py-3 font-display text-xl font-bold">Validar</button>
      </form>
    </main>
  );
}
