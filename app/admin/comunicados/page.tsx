import { getRole, MANAGERS } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Flash, Restricted } from "@/components/admin/ui";
import { Area, Check, DeleteBtn, Submit, Text } from "@/components/admin/forms";
import { saveAnnouncement, deleteAnnouncement } from "../clube-actions";
import { dateBR } from "@/lib/format";

export default async function Comunicados({ searchParams }: { searchParams: { ok?: string; erro?: string } }) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  const { data } = await createServerSupabase().from("announcements").select("id,title,body,published,created_at").order("created_at", { ascending: false }).limit(100);
  return (
    <main className="max-w-2xl">
      <h1 className="font-display text-4xl font-extrabold">Comunicados da diretoria</h1>
      <p className="mt-1 text-sm text-white/70">Aparecem na área do sócio, só para quem está logado.</p>
      <div className="mt-4"><Flash ok={searchParams.ok} erro={searchParams.erro} /></div>
      <details className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10" open={!data?.length}>
        <summary className="cursor-pointer font-display text-xl font-bold">Novo comunicado</summary>
        <form action={saveAnnouncement} className="mt-3 space-y-3">
          <Text id="title" label="Título" maxLength={150} /><Area id="body" label="Mensagem" rows={5} />
          <Check id="published" label="Publicar agora" defaultChecked /><Submit>Salvar comunicado</Submit>
        </form>
      </details>
      <ul className="mt-5 space-y-3">
        {(data ?? []).map((a) => (
          <li key={a.id} className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10">
            <div className="flex items-start justify-between gap-3">
              <div><p className="font-semibold">{a.title}</p><p className="text-xs text-white/60">{dateBR(a.created_at)} · {a.published ? "Publicado" : "Rascunho"}</p></div>
              <DeleteBtn action={deleteAnnouncement} id={a.id} what={`comunicado ${a.title}`} />
            </div>
            <details className="mt-2"><summary className="cursor-pointer text-sm underline">Editar</summary>
              <form action={saveAnnouncement} className="mt-3 space-y-3">
                <input type="hidden" name="id" value={a.id} />
                <Text id={`t-${a.id}`} name="title" label="Título" defaultValue={a.title} maxLength={150} />
                <Area id={`b-${a.id}`} name="body" label="Mensagem" defaultValue={a.body} rows={5} />
                <Check id="published" label="Publicado" defaultChecked={a.published} /><Submit>Salvar alterações</Submit>
              </form></details>
          </li>))}
      </ul>
    </main>
  );
}
