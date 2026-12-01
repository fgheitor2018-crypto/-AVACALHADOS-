"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconGear, IconHome, IconPeople, IconStore, IconTrophy } from "@/components/Icons";

const VISIBLE = ["/noticias", "/jogos", "/painel", "/loja", "/historia"];

export function BottomNav() {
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
    <>
      <div aria-hidden className="h-24" />
      <nav aria-label="Navegação do aplicativo" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-navy-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="mx-auto flex max-w-2xl justify-around">
          {items.map(({ href, label, Icon, on }) => (
            <li key={label} className="flex-1">
              <Link href={href} aria-current={on ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-xs font-semibold ${on ? "text-brand-red" : "text-white/80"}`}>
                <Icon className="h-6 w-6" />
                {label}
                {on && <span aria-hidden className="absolute bottom-0 h-0.5 w-10 rounded bg-brand-red" />}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
