import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/SiteHeader";
import { dateBR } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notícias | A.E. Avacalhados" };

export default async function Noticias() {
  const { data } = await createServerSupabase().from("news").select("id,title,image_url,created_at").eq("published", true).order("created_at", { ascending: false }).limit(50);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 py-8">
        <h1 className="font-display text-4xl font-extrabold">Notícias do clube</h1>
        {data?.length ? (
          <ul className="mt-5 space-y-3">
            {data.map((n) => (
              <li key={n.id}>
                <Link href={`/noticias/${n.id}`} className="flex gap-3 rounded-xl bg-navy-800 p-3 ring-1 ring-white/10 hover:bg-navy-700">
                  {n.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={n.image_url} alt="" className="h-20 w-24 shrink-0 rounded-lg object-cover" />}
                  <span><span className="block font-semibold leading-snug">{n.title}</span><span className="text-xs text-white/60">{dateBR(n.created_at)}</span></span>
                </Link>
              </li>))}
          </ul>
        ) : <p className="mt-4 text-white/70">Nenhuma notícia publicada ainda.</p>}
      </main>
    </>
  );
}
