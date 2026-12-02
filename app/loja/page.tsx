import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { IconBag } from "@/components/Icons";
import { brl } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Loja Oficial | A.E. Avacalhados" };

export default async function Loja() {
  const supabase = createServerSupabase();
  const [{ data: items }, { data: wa }, { data: { user } }] = await Promise.all([
    supabase.rpc("shop_products"),
    supabase.from("app_settings").select("value").eq("key", "whatsapp").maybeSingle(),
    supabase.auth.getUser(),
  ]);
  const whatsapp = wa?.value as string | undefined;
  const isMember = !!items?.[0]?.is_member;
  const number = items?.[0]?.member_number as number | undefined;

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="flex items-center gap-2 font-display text-4xl font-extrabold"><IconBag className="h-8 w-8 text-gold-400" />Loja Oficial</h1>
      {isMember ? (
        <p className="mt-2 rounded-xl border border-emerald-500/50 bg-emerald-900/30 p-3 text-sm">Você é sócio ativo: os preços abaixo já são os <strong>preços de sócio</strong>.</p>
      ) : (
        <p className="mt-2 rounded-xl border border-gold-500/50 bg-navy-800 p-3 text-sm">
          <strong>Sócio paga menos!</strong>{" "}
          {user ? <>Ative sua mensalidade para liberar o preço de sócio. <Link href="/painel" className="underline">Ir para minha carteirinha</Link></>
                : <>Faça seu cadastro e fique com a carteirinha ativa. <Link href="/cadastro" className="underline">Quero ser sócio</Link></>}
        </p>
      )}

      {items?.length ? (
        <ul className="mt-5 grid grid-cols-2 gap-3">
          {items.map((p: any) => {
            const price = isMember && p.member_price_cents ? p.member_price_cents : p.price_cents;
            const msg = `Olá! Quero pedir: ${p.name} (${brl(price)}${isMember && p.member_price_cents ? `, preço de sócio nº ${String(number).padStart(5, "0")}` : ""}). Tamanho: `;
            return (
              <li key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-navy-800">
                {p.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.image_url} alt={p.name} className="aspect-square w-full object-cover" />}
                <div className="flex flex-1 flex-col p-3">
                  <h2 className="font-display text-xl font-bold leading-tight">{p.name}</h2>
                  {p.description && <p className="mt-1 line-clamp-3 text-xs text-white/70">{p.description}</p>}
                  {p.sizes && <p className="mt-1 text-xs text-white/60">Tamanhos: {p.sizes}</p>}
                  <div className="mt-2">
                    {isMember && p.member_price_cents ? (
                      <><span className="text-xs text-white/50 line-through">{brl(p.price_cents)}</span>
                        <span className="ml-2 font-display text-2xl font-extrabold text-emerald-300">{brl(p.member_price_cents)}</span></>
                    ) : <span className="font-display text-2xl font-extrabold">{brl(p.price_cents)}</span>}
                  </div>
                  {whatsapp ? (
                    <a href={`https://wa.me/55${whatsapp}?text=${encodeURIComponent(msg)}`} rel="noopener noreferrer"
                      className="gold-btn mt-3 rounded-full px-3 py-2 text-center text-sm font-extrabold uppercase">Pedir pelo WhatsApp</a>
                  ) : <p className="mt-3 text-xs text-white/60">Fale com a diretoria para pedir.</p>}
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-8 text-center text-white/80">Em breve, camisas e produtos do Avacalhados por aqui.</p>}
    </main>
  );
}
