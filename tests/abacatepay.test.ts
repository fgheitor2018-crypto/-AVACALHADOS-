import test from "node:test";
import assert from "node:assert/strict";
import { mapAbacateStatus, toE164BR, stripDataUrl } from "../lib/abacatepay";

test("mapeia status do Abacate Pay", () => {
  assert.equal(mapAbacateStatus("PAID"), "approved");
  assert.equal(mapAbacateStatus("PENDING"), "pending");
  assert.equal(mapAbacateStatus("EXPIRED"), "expired");
  assert.equal(mapAbacateStatus("CANCELLED"), "cancelled");
  assert.equal(mapAbacateStatus("REFUNDED"), "ignore");
  assert.equal(mapAbacateStatus("QUALQUER"), "ignore");
});
test("formata telefone brasileiro", () => {
  assert.equal(toE164BR("(11) 99999-8888"), "+5511999998888");
  assert.equal(toE164BR("1133334444"), "+551133334444");
  assert.equal(toE164BR(null), "");
});
test("remove prefixo data URL do QR", () => {
  assert.equal(stripDataUrl("data:image/png;base64,AAA"), "AAA");
  assert.equal(stripDataUrl("AAA"), "AAA");
});
