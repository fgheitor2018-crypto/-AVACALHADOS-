import test from "node:test";
import assert from "node:assert/strict";
import { mapMpStatus } from "../lib/mpStatus";

test("mapeia status do Mercado Pago", () => {
  assert.equal(mapMpStatus("approved"), "approved");
  assert.equal(mapMpStatus("pending"), "pending");
  assert.equal(mapMpStatus("in_process"), "pending");
  assert.equal(mapMpStatus("rejected"), "rejected");
  assert.equal(mapMpStatus("cancelled", "expired"), "expired");
  assert.equal(mapMpStatus("cancelled"), "cancelled");
  assert.equal(mapMpStatus("refunded"), "ignore");
  assert.equal(mapMpStatus("charged_back"), "ignore");
});
