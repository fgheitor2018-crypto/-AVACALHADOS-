import { createServerSupabase } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/SiteHeader";
import { IconBag } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Loja Oficial | A.E. Avacalhados" };

export default async function Loja() {
  const { data } = await createServerSupabase().from("app_settings").select("value").eq("key", "whatsapp").maybeSingle();
  const wa = data?.value;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-md px-5 py-12 text-center">
        <IconBag className="mx-auto h-16 w-16 text-gold-400" />
        <h1 className="mt-4 font-display text-4xl font-extrabold">Loja Oficial</h1>
        <p className="mt-2 text-white/80">Em breve, camisas e produtos do Avacalhados por aqui.</p>
        {wa && <a href={`https://wa.me/55${wa}`} rel="noopener noreferrer" className="gold-btn mt-6 inline-block rounded-full px-6 py-3 font-display text-xl font-bold">Falar com a diretoria</a>}
      </main>
    </>
  );
}
