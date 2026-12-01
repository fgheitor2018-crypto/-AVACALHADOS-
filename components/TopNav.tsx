"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconGear, IconHome, IconPeople, IconStore, IconTrophy } from "@/components/Icons";

const VISIBLE = ["/noticias", "/jogos", "/painel", "/loja", "/historia"];

export function TopNav() {
  const p = usePathname() ?? "/";
  const show = p === "/" || VISIBLE.some((s) => p === s || p.startsWith(s + "/"));
  if (!show) return null;
  const items = [
    { href: "/", label: "Início", Icon: IconHome, on: p === "/" },
    { href: "/painel#carteirinha", label: "Sócio", Icon: IconPeople, on: p.startsWith("/painel") },
    { href: "/loja", label: "Loja", Icon: IconStore, on: p.startsWith("/loja") },
    { href: "/jogos", label: "Time", Icon: IconTrophy, on: p.startsWith("/jogos") || p.startsWith("/historia") || p.startsWith("/noticias") },
    { href: "/painel#perfil", label: "Perfil", Icon: IconGear, on: false },
  ];
  return (
    <nav aria-label="Navegação do aplicativo" className="sticky top-0 z-40 border-b border-white/10 bg-navy-900/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <ul className="mx-auto flex max-w-2xl justify-around">
        {items.map(({ href, label, Icon, on }) => (
          <li key={label} className="flex-1">
            <Link href={href} aria-current={on ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 border-b-2 py-2 text-[11px] font-semibold ${on ? "border-brand-red text-brand-red" : "border-transparent text-white/80"}`}>
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
