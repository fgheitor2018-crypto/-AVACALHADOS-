import { createServerSupabase } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/SiteHeader";
import { MatchList } from "@/components/MatchList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jogos | A.E. Avacalhados" };

export default async function Jogos() {
  const supabase = createServerSupabase();
  const now = new Date().toISOString();
  const [{ data: next }, { data: past }] = await Promise.all([
    supabase.from("matches").select("*").gte("kickoff_at", now).order("kickoff_at").limit(30),
    supabase.from("matches").select("*").lt("kickoff_at", now).order("kickoff_at", { ascending: false }).limit(30),
  ]);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 py-8">
        <h1 className="font-display text-4xl font-extrabold">Calendário de jogos</h1>
        <h2 className="mb-3 mt-6 font-display text-2xl font-bold">Próximos jogos</h2>
        <MatchList matches={next ?? []} empty="Nenhuma partida marcada." />
        <h2 className="mb-3 mt-8 font-display text-2xl font-bold">Resultados</h2>
        <MatchList matches={past ?? []} empty="Nenhum resultado publicado ainda." />
      </main>
    </>
  );
}
