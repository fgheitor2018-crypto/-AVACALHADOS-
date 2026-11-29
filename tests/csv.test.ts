import test from "node:test";
import assert from "node:assert/strict";
import { csvCell, toCsv, centsToStr } from "../lib/csv";

test("neutraliza fórmulas e escapa aspas", () => {
  assert.equal(csvCell("=1+1"), "'=1+1");
  assert.equal(csvCell('a "b"'), '"a ""b"""');
  assert.equal(csvCell("x;y"), '"x;y"');
  assert.equal(csvCell(null), "");
});
test("formata centavos e monta linhas", () => {
  assert.equal(centsToStr(1000), "10,00");
  assert.equal(toCsv([["a", "b"], [1, 2]]), "\uFEFFa;b\r\n1;2");
});
