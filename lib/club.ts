export const kickoffLabel = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// valor para <input type="datetime-local"> no horário de Brasília
export const kickoffInput = (iso: string) => new Date(new Date(iso).getTime() - 3 * 3600_000).toISOString().slice(0, 16);

export const CLUB = "A.E. Avacalhados";
export type MatchRow = { opponent: string; is_home: boolean; home_score: number | null; away_score: number | null };
// home_score = gols do Avacalhados; away_score = gols do adversário
export function matchTitle(m: MatchRow) {
  const sc = m.home_score !== null && m.away_score !== null;
  if (m.is_home) return sc ? `${CLUB} ${m.home_score} x ${m.away_score} ${m.opponent}` : `${CLUB} x ${m.opponent}`;
  return sc ? `${m.opponent} ${m.away_score} x ${m.home_score} ${CLUB}` : `${m.opponent} x ${CLUB}`;
}
export const paragraphs = (t: string) => t.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
