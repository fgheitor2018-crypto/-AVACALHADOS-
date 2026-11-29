import { getRole, MANAGERS } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Flash, Restricted } from "@/components/admin/ui";
import { Area, Check, DeleteBtn, ImageField, Submit, Text } from "@/components/admin/forms";
import { saveNews, deleteNews } from "../clube-actions";
import { dateBR } from "@/lib/format";

export default async function Noticias({ searchParams }: { searchParams: { ok?: string; erro?: string } }) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  const { data } = await createServerSupabase().from("news").select("id,title,body,image_url,published,created_at").order("created_at", { ascending: false }).limit(100);
  return (
    <main className="max-w-2xl">
      <h1 className="font-display text-4xl font-extrabold">Notícias</h1>
      <div className="mt-4"><Flash ok={searchParams.ok} erro={searchParams.erro} /></div>
      <details className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10" open={!data?.length}>
        <summary className="cursor-pointer font-display text-xl font-bold">Nova notícia</summary>
        <form action={saveNews} encType="multipart/form-data" className="mt-3 space-y-3">
          <Text id="title" label="Título" maxLength={150} /><Area id="body" label="Texto (deixe uma linha em branco entre parágrafos)" />
          <ImageField label="Imagem (opcional)" /><Check id="published" label="Publicar agora" defaultChecked /><Submit>Salvar notícia</Submit>
        </form>
      </details>
      <ul className="mt-5 space-y-3">
        {(data ?? []).map((n) => (
          <li key={n.id} className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10">
            <div className="flex items-start justify-between gap-3">
              <div><p className="font-semibold">{n.title}</p><p className="text-xs text-white/60">{dateBR(n.created_at)} · {n.published ? "Publicada" : "Rascunho"}</p></div>
              <DeleteBtn action={deleteNews} id={n.id} what={`notícia ${n.title}`} />
            </div>
            <details className="mt-2"><summary className="cursor-pointer text-sm underline">Editar</summary>
              <form action={saveNews} encType="multipart/form-data" className="mt-3 space-y-3">
                <input type="hidden" name="id" value={n.id} />
                <Text id={`t-${n.id}`} label="Título" defaultValue={n.title} maxLength={150} name="title" />
                <Area id={`b-${n.id}`} name="body" label="Texto" defaultValue={n.body} />
                <ImageField id={`i-${n.id}`} label={n.image_url ? "Trocar imagem" : "Imagem (opcional)"} />
                <Check id="published" label="Publicada" defaultChecked={n.published} /><Submit>Salvar alterações</Submit>
              </form></details>
          </li>))}
      </ul>
    </main>
  );
}
