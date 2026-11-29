import { getRole, MANAGERS } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Flash, Restricted, inputCls } from "@/components/admin/ui";
import { DeleteBtn, Submit, Text } from "@/components/admin/forms";
import { saveMatch, deleteMatch } from "../clube-actions";
import { kickoffInput, kickoffLabel, matchTitle } from "@/lib/club";

function MatchForm({ m }: { m?: any }) {
  const k = m?.id ?? "new";
  return (
    <form action={saveMatch} className="mt-3 space-y-3">
      {m && <input type="hidden" name="id" value={m.id} />}
      <Text id={`o-${k}`} name="opponent" label="Adversário" defaultValue={m?.opponent} maxLength={80} />
      <Text id={`k-${k}`} name="kickoff" type="datetime-local" label="Data e hora (horário de Brasília)" defaultValue={m ? kickoffInput(m.kickoff_at) : ""} />
      <Text id={`v-${k}`} name="venue" label="Local" required={false} defaultValue={m?.venue} />
      <Text id={`c-${k}`} name="competition" label="Campeonato" required={false} defaultValue={m?.competition} />
      <div><label htmlFor={`h-${k}`} className="mb-1 block text-sm font-semibold">Mando de campo</label>
        <select id={`h-${k}`} name="is_home" defaultValue={m?.is_home === false ? "away" : "home"} className={inputCls}><option value="home">Avacalhados em casa</option><option value="away">Avacalhados fora</option></select></div>
      <div className="grid grid-cols-2 gap-3">
        <Text id={`hs-${k}`} name="home_score" label="Gols do Avacalhados" required={false} defaultValue={m?.home_score} inputMode="numeric" />
        <Text id={`as-${k}`} name="away_score" label="Gols do adversário" required={false} defaultValue={m?.away_score} inputMode="numeric" />
      </div>
      <p className="text-xs text-white/60">Preencha os gols só depois do jogo para publicar o resultado.</p>
      <Submit>Salvar partida</Submit>
    </form>
  );
}

export default async function Jogos({ searchParams }: { searchParams: { ok?: string; erro?: string } }) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  const { data } = await createServerSupabase().from("matches").select("*").order("kickoff_at", { ascending: false }).limit(100);
  return (
    <main className="max-w-2xl">
      <h1 className="font-display text-4xl font-extrabold">Jogos e resultados</h1>
      <div className="mt-4"><Flash ok={searchParams.ok} erro={searchParams.erro} /></div>
      <details className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10" open={!data?.length}>
        <summary className="cursor-pointer font-display text-xl font-bold">Nova partida</summary><MatchForm />
      </details>
      <ul className="mt-5 space-y-3">
        {(data ?? []).map((m) => (
          <li key={m.id} className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10">
            <div className="flex items-start justify-between gap-3">
              <div><p className="font-semibold">{matchTitle(m)}</p><p className="text-xs text-white/60">{kickoffLabel(m.kickoff_at)}{m.venue ? ` · ${m.venue}` : ""}</p></div>
              <DeleteBtn action={deleteMatch} id={m.id} what={`partida contra ${m.opponent}`} />
            </div>
            <details className="mt-2"><summary className="cursor-pointer text-sm underline">Editar ou lançar resultado</summary><MatchForm m={m} /></details>
          </li>))}
      </ul>
    </main>
  );
}
