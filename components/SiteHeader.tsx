import Image from "next/image";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between gap-3 bg-navy-800 px-5 py-3 ring-1 ring-white/10">
      <Link href="/" className="flex items-center gap-2" aria-label="A.E. Avacalhados, início">
        <Image src="/escudo.jpg" alt="" width={40} height={40} className="h-10 w-10 rounded-md" />
        <span className="font-display text-xl font-bold">A.E. Avacalhados</span>
      </Link>
      <nav aria-label="Principal" className="flex gap-4 text-sm font-semibold">
        <Link href="/noticias" className="underline-offset-4 hover:underline">Notícias</Link>
        <Link href="/jogos" className="underline-offset-4 hover:underline">Jogos</Link>
      </nav>
    </header>
  );
}
