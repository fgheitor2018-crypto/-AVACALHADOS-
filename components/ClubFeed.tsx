import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { MatchList } from "@/components/MatchList";
import { dateBR } from "@/lib/format";
import { paragraphs } from "@/lib/club";

// Comunicados e próximos jogos para a área do sócio
export async function ClubFeed() {
  const supabase = createServerSupabase();
  const [{ data: notes }, { data: next }] = await Promise.all([
    supabase.from("announcements").select("id,title,body,created_at").eq("published", true).order("created_at", { ascending: false }).limit(5),
    supabase.from("matches").select("*").gte("kickoff_at", new Date().toISOString()).order("kickoff_at").limit(3),
  ]);
  return (
    <>
      <section className="mt-8" aria-labelledby="com">
        <h2 id="com" className="font-display text-2xl font-bold">Comunicados da diretoria</h2>
        {notes?.length ? (
          <ul className="mt-3 space-y-3">
            {notes.map((n) => (
              <li key={n.id} className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10">
                <p className="font-semibold">{n.title}</p><p className="text-xs text-white/60">{dateBR(n.created_at)}</p>
                {paragraphs(n.body).map((p, i) => <p key={i} className="mt-2 text-sm">{p}</p>)}
              </li>))}
          </ul>
        ) : <p className="mt-2 text-sm text-white/70">Nenhum comunicado no momento.</p>}
      </section>
      <section className="mt-8" aria-labelledby="prox">
        <h2 id="prox" className="font-display text-2xl font-bold">Próximos jogos</h2>
        <div className="mt-3"><MatchList matches={next ?? []} empty="Nenhuma partida marcada." /></div>
        <Link href="/jogos" className="mt-2 inline-block text-sm underline">Ver calendário completo</Link>
      </section>
    </>
  );
}
