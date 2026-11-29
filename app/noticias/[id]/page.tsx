import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/SiteHeader";
import { dateBR } from "@/lib/format";
import { paragraphs } from "@/lib/club";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Noticia({ params }: { params: { id: string } }) {
  const { data: n } = UUID.test(params.id)
    ? await createServerSupabase().from("news").select("title,body,image_url,created_at").eq("id", params.id).eq("published", true).maybeSingle()
    : { data: null };
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 py-8">
        {n ? (
          <article>
            <h1 className="font-display text-4xl font-extrabold leading-tight">{n.title}</h1>
            <p className="mt-1 text-sm text-white/60">{dateBR(n.created_at)}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {n.image_url && <img src={n.image_url} alt="" className="mt-4 w-full rounded-xl object-cover" />}
            <div className="mt-4 space-y-3 text-lg leading-relaxed">{paragraphs(n.body).map((p, i) => <p key={i}>{p}</p>)}</div>
          </article>
        ) : <p>Notícia não encontrada.</p>}
        <Link href="/noticias" className="mt-6 inline-block underline">‹ Todas as notícias</Link>
      </main>
    </>
  );
}
