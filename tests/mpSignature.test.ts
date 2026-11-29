import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyMpSignature } from "../lib/mpSignature";

const secret = "segredo-de-teste";
const sign = (id: string, req: string, ts: string) =>
  `ts=${ts},v1=${createHmac("sha256", secret).update(`id:${id};request-id:${req};ts:${ts};`).digest("hex")}`;

test("aceita assinatura correta", () => {
  assert.equal(verifyMpSignature({ xSignature: sign("123456", "req-1", "1700000000"), xRequestId: "req-1", dataId: "123456", secret }), true);
});
test("recusa data.id diferente", () => {
  assert.equal(verifyMpSignature({ xSignature: sign("123456", "req-1", "1700000000"), xRequestId: "req-1", dataId: "999", secret }), false);
});
test("recusa segredo errado", () => {
  assert.equal(verifyMpSignature({ xSignature: sign("123456", "req-1", "1700000000"), xRequestId: "req-1", dataId: "123456", secret: "outro" }), false);
});
test("recusa header ausente ou malformado", () => {
  assert.equal(verifyMpSignature({ xSignature: null, xRequestId: "r", dataId: "1", secret }), false);
  assert.equal(verifyMpSignature({ xSignature: "lixo", xRequestId: "r", dataId: "1", secret }), false);
});
