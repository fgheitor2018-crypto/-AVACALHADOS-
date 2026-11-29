import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { BillingError, startMonthlyPix } from "@/services/billing";

export const dynamic = "force-dynamic";

export async function POST() {
  const { data: { user } } = await createServerSupabase().auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "Faça login para pagar." }, { status: 401 });
  try {
    return NextResponse.json(await startMonthlyPix(user.id, user.email));
  } catch (e) {
    if (e instanceof BillingError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "Erro inesperado. Tente de novo." }, { status: 500 });
  }
}
