import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Só lê o status gravado no banco (RLS: o sócio só enxerga os próprios pagamentos)
export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!UUID.test(params.id)) return NextResponse.json({ error: "Pagamento inválido." }, { status: 400 });
  const { data, error } = await createServerSupabase().from("payments").select("status,approved_at").eq("id", params.id).maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Pagamento não encontrado." }, { status: 404 });
  return NextResponse.json(data);
}
