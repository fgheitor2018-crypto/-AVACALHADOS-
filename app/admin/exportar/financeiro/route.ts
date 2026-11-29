import { NextResponse } from "next/server";
import { getRole, ALL_ROLES, monthRange, one } from "@/lib/admin";
import { createServerSupabase, createServiceClient } from "@/lib/supabase/server";
import { toCsv, centsToStr } from "@/lib/csv";
import { STATUS_LABEL } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const me = await getRole();
  if (!me || !ALL_ROLES.includes(me.role)) return new NextResponse("Acesso restrito", { status: 403 });
  const { mes, start, end } = monthRange(new URL(req.url).searchParams.get("mes") ?? undefined);
  const { data } = await createServerSupabase().from("payments")
    .select("created_at,approved_at,amount_cents,status,is_duplicate,mp_payment_id,members(member_number,profiles(full_name))")
    .gte("created_at", start).lt("created_at", end).order("created_at").limit(10000);
  const rows: unknown[][] = [["Data", "Sócio", "Número", "Valor (R$)", "Situação", "Duplicado", "Transação Mercado Pago"]];
  for (const r of data ?? []) {
    const m = one<any>(r.members); const pr = one<any>(m?.profiles);
    rows.push([new Date(r.approved_at ?? r.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }), pr?.full_name ?? "", m ? String(m.member_number).padStart(5, "0") : "", centsToStr(r.amount_cents), STATUS_LABEL[r.status], r.is_duplicate ? "Sim" : "Não", r.mp_payment_id ?? ""]);
  }
  await createServiceClient().from("audit_logs").insert({ actor_id: me.userId, action: "report_exported", entity: "payments", entity_id: mes, details: { rows: rows.length - 1 } });
  return new NextResponse(toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="financeiro-${mes}.csv"`, "Cache-Control": "no-store" } });
}
