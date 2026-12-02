import Link from "next/link";
import type { AdminRole } from "@/types";

export function AdminNav({ role }: { role: AdminRole }) {
  const items = [
    { href: "/admin", label: "Painel", roles: ["superadmin", "admin", "financeiro"] },
    { href: "/admin/socios", label: "Sócios", roles: ["superadmin", "admin"] },
    { href: "/admin/financeiro", label: "Financeiro", roles: ["superadmin", "admin", "financeiro"] },
    { href: "/admin/noticias", label: "Notícias", roles: ["superadmin", "admin"] },
    { href: "/admin/jogos", label: "Jogos", roles: ["superadmin", "admin"] },
    { href: "/admin/produtos", label: "Loja", roles: ["superadmin", "admin"] },
    { href: "/admin/comunicados", label: "Comunicados", roles: ["superadmin", "admin"] },
    { href: "/admin/banners", label: "Banners", roles: ["superadmin", "admin"] },
    { href: "/admin/ajustes", label: "Ajustes", roles: ["superadmin", "admin"] },
    { href: "/admin/validar", label: "Validar carteirinha", roles: ["superadmin", "admin"] },
    { href: "/admin/auditoria", label: "Registro de ações", roles: ["superadmin", "admin"] },
  ].filter((i) => i.roles.includes(role));
  return (
    <nav aria-label="Menu da diretoria" className="flex gap-1 overflow-x-auto bg-navy-800 px-3 py-2 ring-1 ring-white/10">
      <Link href="/painel" className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10">‹ Minha área</Link>
      {items.map((i) => (
        <Link key={i.href} href={i.href} className="whitespace-nowrap rounded-lg px-3 py-2 font-semibold hover:bg-white/10">{i.label}</Link>
      ))}
    </nav>
  );
}

export function Flash({ ok, erro }: { ok?: string; erro?: string }) {
  if (!ok && !erro) return null;
  return (
    <p role={erro ? "alert" : "status"} className={`mb-4 rounded-lg px-3 py-2 text-sm ${erro ? "bg-brand-red/25 ring-1 ring-brand-red" : "bg-emerald-600/30 ring-1 ring-emerald-500"}`}>
      {erro ?? ok}
    </p>
  );
}

export function Stat({ label, value, tone }: { label: string; value: string | number; tone?: "red" | "green" }) {
  return (
    <div className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10">
      <p className="text-sm text-white/70">{label}</p>
      <p className={`mt-1 font-display text-3xl font-extrabold ${tone === "red" ? "text-red-300" : tone === "green" ? "text-emerald-300" : ""}`}>{value}</p>
    </div>
  );
}

export const Restricted = () => (
  <main className="mx-auto max-w-md p-8">
    <h1 className="font-display text-3xl font-bold">Acesso restrito</h1>
    <p className="mt-2 text-white/80">Sua conta não tem permissão para ver esta página.</p>
  </main>
);

export const STATUS_LABEL: Record<string, string> = {
  pending: "Pendente", active: "Ativo", overdue: "Inadimplente", suspended: "Suspenso",
  approved: "Pago", rejected: "Recusado", expired: "Expirado", cancelled: "Cancelado",
};

export const inputCls = "w-full rounded-lg border border-white/25 bg-navy-900 px-3 py-2 text-base";
export const btnCls = "rounded-lg bg-brand-red px-4 py-2 font-display text-lg font-bold hover:bg-brand-redDark";
export const btnGhost = "rounded-lg border-2 border-white px-4 py-2 font-display text-lg font-bold hover:bg-white/10";
