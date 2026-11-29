import { createHmac, timingSafeEqual } from "node:crypto";

// Valida o header x-signature do Mercado Pago: HMAC-SHA256 de "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"
export function verifyMpSignature(i: { xSignature: string | null; xRequestId: string | null; dataId: string | null; secret: string }): boolean {
  if (!i.xSignature || !i.secret) return false;
  let ts = "", v1 = "";
  for (const part of i.xSignature.split(",")) {
    const [k, ...v] = part.split("=");
    if (k.trim() === "ts") ts = v.join("=").trim();
    else if (k.trim() === "v1") v1 = v.join("=").trim();
  }
  if (!ts || !v1) return false;
  let manifest = "";
  if (i.dataId) manifest += `id:${/^[a-z0-9]+$/i.test(i.dataId) ? i.dataId.toLowerCase() : i.dataId};`;
  if (i.xRequestId) manifest += `request-id:${i.xRequestId};`;
  manifest += `ts:${ts};`;
  const expected = Buffer.from(createHmac("sha256", i.secret).update(manifest).digest("hex"));
  const given = Buffer.from(v1);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
