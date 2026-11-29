import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { verifyMpSignature } from "@/lib/mpSignature";
import { ANOMALIES, processPaymentNotification } from "@/services/webhook";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret) { console.error("MERCADOPAGO_WEBHOOK_SECRET não configurado"); return NextResponse.json({ error: "config" }, { status: 500 }); }

  const url = new URL(req.url);
  const dataId = url.searchParams.get("data.id");
  const raw = await req.text();
  const db = createServiceClient();

  const valid = verifyMpSignature({
    xSignature: req.headers.get("x-signature"), xRequestId: req.headers.get("x-request-id"), dataId, secret,
  });
  if (!valid) {
    await db.from("payment_webhook_events").insert({ payload: { rejected: true, body: raw.slice(0, 500) }, signature_valid: false, error: "invalid_signature" });
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let body: any = {};
  try { body = JSON.parse(raw || "{}"); } catch { /* corpo vazio ou inválido: segue só com a query */ }
  const type = body.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  if (type !== "payment" || !dataId) return NextResponse.json({ ok: true, ignored: true }); // outros tópicos: confirma recebimento

  // Idempotência: a mesma notificação (id) não é registrada duas vezes
  const eventKey = body.id != null ? String(body.id) : null;
  let eventId: string | null = null;
  const ins = await db.from("payment_webhook_events")
    .insert({ mp_event_id: eventKey, mp_payment_id: dataId, payload: body, signature_valid: true }).select("id").single();
  if (ins.data) eventId = ins.data.id;
  else if (ins.error?.code === "23505" && eventKey) {
    const ex = await db.from("payment_webhook_events").select("id,processed").eq("mp_event_id", eventKey).single();
    if (ex.data?.processed) return NextResponse.json({ ok: true, duplicate: true });
    eventId = ex.data?.id ?? null;
  } else { console.error(ins.error); return NextResponse.json({ error: "db" }, { status: 500 }); }

  try {
    const result = await processPaymentNotification(dataId);
    await db.from("payment_webhook_events").update({
      processed: true, processed_at: new Date().toISOString(), error: ANOMALIES.includes(result) ? result : null,
    }).eq("id", eventId!);
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    console.error("webhook", e);
    await db.from("payment_webhook_events").update({ error: String((e as Error).message).slice(0, 300) }).eq("id", eventId!);
    return NextResponse.json({ error: "retry" }, { status: 500 }); // 5xx faz o Mercado Pago tentar de novo
  }
}
