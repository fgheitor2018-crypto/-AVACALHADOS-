import { createServerSupabase } from "@/lib/supabase/server";
import type { AdminRole } from "@/types";

export async function getRole(): Promise<{ userId: string; role: AdminRole } | null> {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle();
  return data ? { userId: user.id, role: data.role as AdminRole } : null;
}

export const MANAGERS: AdminRole[] = ["superadmin", "admin"];
export const ALL_ROLES: AdminRole[] = ["superadmin", "admin", "financeiro"];

export const monthRange = (mes: string | undefined) => {
  const m = mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) ? mes : new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).format(new Date());
  const [y, mo] = m.split("-").map(Number);
  const next = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
  return { mes: m, start: `${m}-01T00:00:00-03:00`, end: `${next}-01T00:00:00-03:00` };
};

export const maskCpf = (c: string) => `•••.•••.•••-${c.slice(-2)}`;
export const fmtCpf = (c: string) => c.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
export const one = <T,>(v: T | T[] | null | undefined): T | undefined => (Array.isArray(v) ? v[0] : v ?? undefined);
