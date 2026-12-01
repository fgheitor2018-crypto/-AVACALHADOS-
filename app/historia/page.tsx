import Image from "next/image";
import { createServerSupabase } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/SiteHeader";
import { paragraphs } from "@/lib/club";

export const dynamic = "force-dynamic";
export const metadata = { title: "História do Time | A.E. Avacalhados" };

export default async function Historia() {
  const { data } = await createServerSupabase().from("app_settings").select("value").eq("key", "about").maybeSingle();
  const text = data?.value ?? "";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 py-8">
        <Image src="/escudo.png" alt="Escudo do A.E. Avacalhados" width={140} height={140} className="crest-glow mx-auto h-32 w-32" />
        <h1 className="mt-4 text-center font-display text-4xl font-extrabold">História do Time</h1>
        <p className="text-center text-white/70">Fundado em 2003</p>
        <div className="mt-5 space-y-3 text-lg leading-relaxed">
          {text ? paragraphs(text).map((p, i) => <p key={i}>{p}</p>) : <p className="text-center text-white/70">A diretoria ainda vai contar a história do clube por aqui.</p>}
        </div>
      </main>
    </>
  );
}
