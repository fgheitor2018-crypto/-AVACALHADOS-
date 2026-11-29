import { NextResponse } from "next/server";
import { getRole, MANAGERS, fmtCpf, one } from "@/lib/admin";
import { createServerSupabase, createServiceClient } from "@/lib/supabase/server";
import { toCsv } from "@/lib/csv";
import { STATUS_LABEL } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return new NextResponse("Acesso restrito", { status: 403 });
  const { data } = await createServerSupabase().from("profiles")
    .select("full_name,cpf,phone,members!inner(member_number,status,joined_at)").order("full_name").limit(10000);
  const rows: unknown[][] = [["Número", "Nome", "CPF", "Telefone", "Situação", "Adesão"]];
  for (const p of data ?? []) { const m = one<any>(p.members); rows.push([String(m.member_number).padStart(5, "0"), p.full_name, fmtCpf(p.cpf), p.phone ?? "", STATUS_LABEL[m.status], m.joined_at]); }
  await createServiceClient().from("audit_logs").insert({ actor_id: me.userId, action: "members_exported", entity: "members", entity_id: "-", details: { rows: rows.length - 1 } });
  return new NextResponse(toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="socios.csv"', "Cache-Control": "no-store" } });
}
