
import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { processPaymentNotification } from "@/services/webhook";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!UUID.test(params.id)) return NextResponse.json({ error: "Pagamento inválido." }, { status: 400 });
  const supabase = createServerSupabase();
  const { data, error } = await supabase.from("payments").select("status,approved_at,mp_payment_id").eq("id", params.id).maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Pagamento não encontrado." }, { status: 404 });

  if (data.status === "pending" && data.mp_payment_id) {
    try { await processPaymentNotification(data.mp_payment_id); } catch (e) { console.error("reconciliação", e); }
    const again = await supabase.from("payments").select("status,approved_at").eq("id", params.id).maybeSingle();
    return NextResponse.json(again.data ?? { status: data.status, approved_at: null });
  }
  return NextResponse.json({ status: data.status, approved_at: data.approved_at });
}
