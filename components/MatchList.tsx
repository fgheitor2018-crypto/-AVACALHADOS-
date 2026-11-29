import { kickoffLabel, matchTitle, type MatchRow } from "@/lib/club";

type M = MatchRow & { id: string; kickoff_at: string; venue: string | null; competition: string | null };

export function MatchList({ matches, empty }: { matches: M[]; empty: string }) {
  if (!matches.length) return <p className="rounded-xl border border-white/15 bg-navy-800 p-5 text-sm text-white/70">{empty}</p>;
  return (
    <ul className="divide-y divide-white/10 rounded-xl bg-navy-800 ring-1 ring-white/10">
      {matches.map((m) => (
        <li key={m.id} className="px-4 py-3">
          <p className="font-display text-xl font-bold leading-tight">{matchTitle(m)}</p>
          <p className="text-sm text-white/70">{kickoffLabel(m.kickoff_at)}{m.venue ? ` · ${m.venue}` : ""}{m.competition ? ` · ${m.competition}` : ""}</p>
        </li>
      ))}
    </ul>
  );
}
