import { getRole, MANAGERS } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Flash, Restricted } from "@/components/admin/ui";
import { Check, DeleteBtn, ImageField, Submit, Text } from "@/components/admin/forms";
import { saveBanner, deleteBanner } from "../clube-actions";

export default async function Banners({ searchParams }: { searchParams: { ok?: string; erro?: string } }) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  const { data } = await createServerSupabase().from("banners").select("*").order("position").order("created_at", { ascending: false });
  return (
    <main className="max-w-2xl">
      <h1 className="font-display text-4xl font-extrabold">Banners</h1>
      <p className="mt-1 text-sm text-white/70">Aparecem na tela inicial, em ordem crescente de posição. Use imagens largas (ex.: 1200 × 500).</p>
      <div className="mt-4"><Flash ok={searchParams.ok} erro={searchParams.erro} /></div>
      <details className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10" open={!data?.length}>
        <summary className="cursor-pointer font-display text-xl font-bold">Novo banner</summary>
        <form action={saveBanner} encType="multipart/form-data" className="mt-3 space-y-3">
          <Text id="title" label="Título (descreve a imagem)" maxLength={100} />
          <Text id="link_url" label="Link ao tocar (opcional)" required={false} placeholder="https://..." />
          <Text id="position" label="Posição" type="number" required={false} defaultValue={0} />
          <ImageField label="Imagem" /><Check id="active" label="Exibir agora" defaultChecked /><Submit>Salvar banner</Submit>
        </form>
      </details>
      <ul className="mt-5 space-y-3">
        {(data ?? []).map((b) => (
          <li key={b.id} className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.image_url} alt={b.title} className="mb-2 max-h-40 w-full rounded-lg object-cover" />
            <div className="flex items-start justify-between gap-3">
              <div><p className="font-semibold">{b.title}</p><p className="text-xs text-white/60">Posição {b.position} · {b.active ? "Exibindo" : "Oculto"}</p></div>
              <DeleteBtn action={deleteBanner} id={b.id} what={`banner ${b.title}`} />
            </div>
            <details className="mt-2"><summary className="cursor-pointer text-sm underline">Editar</summary>
              <form action={saveBanner} encType="multipart/form-data" className="mt-3 space-y-3">
                <input type="hidden" name="id" value={b.id} />
                <Text id={`t-${b.id}`} name="title" label="Título" defaultValue={b.title} maxLength={100} />
                <Text id={`l-${b.id}`} name="link_url" label="Link (opcional)" required={false} defaultValue={b.link_url} />
                <Text id={`p-${b.id}`} name="position" label="Posição" type="number" required={false} defaultValue={b.position} />
                <ImageField id={`i-${b.id}`} label="Trocar imagem" /><Check id="active" label="Exibindo" defaultChecked={b.active} /><Submit>Salvar alterações</Submit>
              </form></details>
          </li>))}
      </ul>
    </main>
  );
}
