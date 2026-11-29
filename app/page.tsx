import Image from "next/image";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { MatchList } from "@/components/MatchList";
import { dateBR } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = createServerSupabase();
  const [{ data: { user } }, { data: settings }, { data: banners }, { data: news }, { data: next }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("app_settings").select("key,value"),
    supabase.from("banners").select("id,title,image_url,link_url").eq("active", true).order("position").limit(5),
    supabase.from("news").select("id,title,image_url,created_at").eq("published", true).order("created_at", { ascending: false }).limit(3),
    supabase.from("matches").select("*").gte("kickoff_at", new Date().toISOString()).order("kickoff_at").limit(3),
  ]);
  const s = Object.fromEntries((settings ?? []).map((r) => [r.key, r.value]));
  const tagline = s.tagline || "Vista a camisa. Seja sócio.";

  return (
    <main className="min-h-screen">
      <section className="relative overflow-hidden bg-navy-900">
        <div aria-hidden className="absolute -right-24 top-0 h-full w-2/3 -skew-x-12 bg-brand-red" />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-8 px-6 py-14 md:flex-row md:py-20">
          <Image src="/escudo.jpg" alt="Escudo do A.E. Avacalhados, fundado em 2003" width={280} height={280} priority className="crest-in h-56 w-56 rounded-2xl md:h-72 md:w-72" />
          <div className="text-center md:text-left">
            <h1 className="font-display text-5xl font-extrabold leading-none md:text-7xl">{tagline}</h1>
            <p className="mt-4 max-w-md text-lg text-white/90">Mensalidade de R$ 10,00 por Pix e carteirinha digital do {s.club_name || "A.E. Avacalhados"} no seu celular.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
              {user ? (
                <Link href="/painel" className="rounded-lg bg-white px-6 py-3 text-center font-display text-xl font-bold text-navy-900 hover:bg-white/90">Minha carteirinha</Link>
              ) : (<>
                <Link href="/cadastro" className="rounded-lg bg-white px-6 py-3 text-center font-display text-xl font-bold text-navy-900 hover:bg-white/90">Quero ser sócio</Link>
                <Link href="/login" className="rounded-lg border-2 border-white px-6 py-3 text-center font-display text-xl font-bold hover:bg-white/10">Entrar</Link>
              </>)}
            </div>
          </div>
        </div>
      </section>

      {!!banners?.length && (
        <section aria-label="Destaques" className="mx-auto flex max-w-5xl snap-x gap-3 overflow-x-auto px-6 pt-8">
          {banners.map((b) => {
            const img = (/* eslint-disable-next-line @next/next/no-img-element */ <img src={b.image_url} alt={b.title} className="h-40 w-[85vw] max-w-xl rounded-xl object-cover md:h-48" />);
            return <div key={b.id} className="shrink-0 snap-center">{b.link_url ? <a href={b.link_url} rel="noopener noreferrer">{img}</a> : img}</div>;
          })}
        </section>
      )}

      <section className="mx-auto grid max-w-5xl gap-8 px-6 py-10 md:grid-cols-2">
        <div>
          <h2 className="mb-3 font-display text-3xl font-bold">Notícias</h2>
          {news?.length ? (
            <ul className="space-y-3">
              {news.map((n) => (
                <li key={n.id}>
                  <Link href={`/noticias/${n.id}`} className="flex gap-3 rounded-xl bg-navy-800 p-3 ring-1 ring-white/10 hover:bg-navy-700">
                    {n.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={n.image_url} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />}
                    <span><span className="block font-semibold leading-snug">{n.title}</span><span className="text-xs text-white/60">{dateBR(n.created_at)}</span></span>
                  </Link>
                </li>))}
            </ul>
          ) : <p className="rounded-xl border border-white/15 bg-navy-800 p-5 text-sm text-white/70">Nenhuma notícia publicada ainda.</p>}
          <Link href="/noticias" className="mt-2 inline-block text-sm underline">Todas as notícias</Link>
        </div>
        <div>
          <h2 className="mb-3 font-display text-3xl font-bold">Próximos jogos</h2>
          <MatchList matches={next ?? []} empty="Nenhuma partida marcada." />
          <Link href="/jogos" className="mt-2 inline-block text-sm underline">Calendário e resultados</Link>
        </div>
      </section>

      {(s.about || s.whatsapp) && (
        <footer className="mx-auto max-w-5xl px-6 pb-12 text-sm text-white/80">
          {s.about && <p className="max-w-xl">{s.about}</p>}
          {s.whatsapp && <p className="mt-2">Fale com a diretoria: <a className="underline" href={`https://wa.me/55${s.whatsapp}`} rel="noopener noreferrer">WhatsApp</a></p>}
        </footer>
      )}
    </main>
  );
}
