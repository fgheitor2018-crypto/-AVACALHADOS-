import test from "node:test";
import assert from "node:assert/strict";
import { parseBRL, centsToInput } from "../lib/money";

test("converte valores em reais para centavos", () => {
  assert.equal(parseBRL("49,90"), 4990);
  assert.equal(parseBRL("49.90"), 4990);
  assert.equal(parseBRL("R$ 1.249,90"), 124990);
  assert.equal(parseBRL("80"), 8000);
  assert.equal(parseBRL("0"), null);
  assert.equal(parseBRL("abc"), null);
  assert.equal(parseBRL("1,234"), null);
});
test("formata centavos para o campo", () => {
  assert.equal(centsToInput(6000), "60,00");
  assert.equal(centsToInput(null), "");
});
