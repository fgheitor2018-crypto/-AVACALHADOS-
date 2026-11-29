import test from "node:test";
import assert from "node:assert/strict";
import { matchTitle, kickoffInput, paragraphs } from "../lib/club";

test("título da partida respeita o mando e o placar", () => {
  assert.equal(matchTitle({ opponent: "Vila FC", is_home: true, home_score: null, away_score: null }), "A.E. Avacalhados x Vila FC");
  assert.equal(matchTitle({ opponent: "Vila FC", is_home: true, home_score: 3, away_score: 1 }), "A.E. Avacalhados 3 x 1 Vila FC");
  assert.equal(matchTitle({ opponent: "Vila FC", is_home: false, home_score: 3, away_score: 1 }), "Vila FC 1 x 3 A.E. Avacalhados");
});
test("converte horário para o campo datetime-local (Brasília)", () => {
  assert.equal(kickoffInput("2026-12-05T18:30:00.000Z"), "2026-12-05T15:30");
});
test("separa parágrafos", () => {
  assert.deepEqual(paragraphs("a\n\nb\n\n\nc"), ["a", "b", "c"]);
});
