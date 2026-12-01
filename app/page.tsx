import Image from "next/image";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { MatchList } from "@/components/MatchList";
import { IconArrow, IconBag, IconCalendar, IconCard, IconCrown, IconMegaphone, IconShield, IconTrophy } from "@/components/Icons";
import { brl, dateBR } from "@/lib/format";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; cls: string }> = {
  active: { label: "SÓCIO ATIVO", cls: "text-emerald-400" },
  pending: { label: "MENSALIDADE PENDENTE", cls: "text-amber-300" },
  overdue: { label: "INADIMPLENTE", cls: "text-red-400" },
  suspended: { label: "SUSPENSO", cls: "text-zinc-300" },
};

const spMonth = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).format(new Date());
function nextDue(paidThisMonth: boolean) {
  const [y, m] = spMonth().split("-").map(Number);
  const add = paidThisMonth ? 1 : 0;
  const d = new Date(Date.UTC(y, m - 1 + add, 10));
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
}

export default async function Home() {
  const supabase = createServerSupabase();
  const [{ data: { user } }, { data: settings }, { data: banners }, { data: news }, { data: next }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("app_settings").select("key,value"),
    supabase.from("banners").select("id,title,image_url,link_url").eq("active", true).order("position").limit(5),
    supabase.from("news").select("id,title,body,image_url,created_at").eq("published", true).order("created_at", { ascending: false }).limit(1),
    supabase.from("matches").select("*").gte("kickoff_at", new Date().toISOString()).order("kickoff_at").limit(3),
  ]);
  const s = Object.fromEntries((settings ?? []).map((r) => [r.key, r.value]));

  let member: { status: string } | null = null, amount = 1000, paid = false;
  if (user) {
    const [m, plan, inv] = await Promise.all([
      supabase.from("members").select("status").eq("user_id", user.id).maybeSingle(),
      supabase.from("membership_plans").select("amount_cents").eq("active", true).limit(1),
      supabase.from("monthly_invoices").select("status").eq("reference_month", `${spMonth()}-01`).eq("status", "approved").limit(1),
    ]);
    member = m.data; amount = plan.data?.[0]?.amount_cents ?? 1000; paid = !!inv.data?.length;
  }
  const st = STATUS[member?.status ?? "pending"];
  const featured = news?.[0];
  const card = "rounded-2xl border border-white/15 bg-gradient-to-b from-navy-800/90 to-navy-900/90 shadow-lg";
  const shortcuts = [
    { href: user ? "/painel#carteirinha" : "/login", label: "Minha Carteirinha", Icon: IconCard },
    { href: user ? "/painel#historico" : "/login", label: "Meus Pagamentos", Icon: IconCalendar },
    { href: "/loja", label: "Loja Oficial", Icon: IconBag },
    { href: "/historia", label: "História do Time", Icon: IconTrophy },
  ];

  return (
    <main className="min-h-screen bg-navy-900">
      <section className="relative overflow-hidden px-5 pb-8 pt-10 text-center"
        style={{ background: "radial-gradient(55% 38% at 12% 8%, rgba(120,170,255,.50), transparent 62%), radial-gradient(48% 34% at 92% 4%, rgba(150,190,255,.40), transparent 62%), linear-gradient(#0a1230, #0f1a3d 80%)" }}>
        <Image src="/escudo.png" alt="Escudo do A.E. Avacalhados, fundado em 2003" width={200} height={200} priority
          className="crest-in crest-glow mx-auto h-44 w-44 md:h-56 md:w-56" />
        <h1 className="mt-3 bg-gradient-to-b from-white to-slate-300 bg-clip-text font-display text-5xl font-extrabold uppercase leading-none text-transparent md:text-7xl">
          {s.club_name || "A.E. Avacalhados"}
        </h1>
        <p className="mx-auto mt-2 flex max-w-sm items-center gap-3 text-sm font-semibold uppercase tracking-[0.4em] text-white/90">
          <span aria-hidden className="h-0.5 flex-1 bg-brand-red" />Sócio Torcedor<span aria-hidden className="h-0.5 flex-1 bg-brand-red" />
        </p>
        <p className="mt-4 font-display text-2xl font-extrabold italic leading-tight text-white">
          {s.tagline || "Juntos somos mais fortes!"}
        </p>
      </section>

      <div className="mx-auto max-w-2xl space-y-4 px-4 pb-6">
        {!user ? (
          <section className={`${card} flex items-center gap-3 p-4`} aria-label="Seja sócio">
            <IconCrown className="h-12 w-12 shrink-0 text-gold-400" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-2xl font-extrabold leading-none">SEJA SÓCIO!</p>
              <p className="text-sm text-white/75">Faça parte dessa família!</p>
            </div>
            <Link href="/cadastro" className="gold-btn flex shrink-0 items-center gap-1 rounded-full px-4 py-2.5 text-sm font-extrabold uppercase">
              Quero ser sócio <IconArrow className="h-4 w-4" />
            </Link>
          </section>
        ) : (
          <section className={`${card} flex items-center gap-3 border-gold-500/60 p-4`} aria-label="Situação do sócio">
            <IconShield className="h-12 w-12 shrink-0 text-gold-400" />
            <div className="min-w-0 flex-1">
              <p className={`font-display text-2xl font-extrabold leading-none ${st.cls}`}>{st.label}</p>
              <p className="text-sm text-white/80">Mensalidade: <strong className="text-white">{brl(amount)}</strong></p>
            </div>
            <div className="border-l border-gold-500/50 pl-3 text-right text-sm">
              <p className="text-white/70">Vencimento:</p>
              <p className="font-display text-xl font-extrabold">{nextDue(paid)}</p>
            </div>
          </section>
        )}

        <nav aria-label="Atalhos" className="grid grid-cols-4 gap-2">
          {shortcuts.map(({ href, label, Icon }) => (
            <Link key={label} href={href} className={`${card} flex flex-col items-center justify-center gap-2 px-1 py-3 text-center text-xs font-semibold leading-tight hover:border-gold-500/60`}>
              <Icon className="h-8 w-8 text-gold-400" />{label}
            </Link>
          ))}
        </nav>

        {!!banners?.length && (
          <section aria-label="Destaques" className="flex snap-x gap-3 overflow-x-auto">
            {banners.map((b) => {
              const img = (/* eslint-disable-next-line @next/next/no-img-element */ <img src={b.image_url} alt={b.title} className="h-36 w-[85vw] max-w-lg rounded-2xl object-cover" />);
              return <div key={b.id} className="shrink-0 snap-center">{b.link_url ? <a href={b.link_url} rel="noopener noreferrer">{img}</a> : img}</div>;
            })}
          </section>
        )}

        <section className={`${card} p-4`} aria-labelledby="ult">
          <div className="flex items-center justify-between">
            <h2 id="ult" className="flex items-center gap-2 font-display text-2xl font-bold"><IconMegaphone className="h-6 w-6 text-brand-red" />Últimas Notícias</h2>
            <Link href="/noticias" className="flex items-center gap-1 text-sm text-blue-200">Ver todas <IconArrow className="h-4 w-4" /></Link>
          </div>
          {featured ? (
            <Link href={`/noticias/${featured.id}`} className="mt-3 flex gap-3 rounded-xl border border-white/10 bg-navy-900/60 p-3">
              {featured.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={featured.image_url} alt="" className="h-24 w-28 shrink-0 rounded-lg object-cover" />}
              <span className="min-w-0">
                <span className="block font-display text-xl font-bold leading-tight">{featured.title}</span>
                <span className="mt-1 line-clamp-2 block text-sm text-white/75">{featured.body}</span>
                <span className="mt-1 block text-xs text-white/60">{dateBR(featured.created_at)}</span>
              </span>
            </Link>
          ) : <p className="mt-3 text-sm text-white/70">Nenhuma notícia publicada ainda.</p>}
        </section>

        <section aria-labelledby="jg">
          <h2 id="jg" className="mb-2 font-display text-2xl font-bold">Próximos jogos</h2>
          <MatchList matches={next ?? []} empty="Nenhuma partida marcada." />
          <Link href="/jogos" className="mt-2 inline-block text-sm text-blue-200 underline">Calendário e resultados</Link>
        </section>

        <aside aria-label="Lema do clube" className="overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-900/70 via-navy-800 to-navy-900 p-6 text-right">
          <p className="font-display text-4xl font-extrabold italic leading-none text-white">AVACALHADOS</p>
          <p className="font-display text-4xl font-extrabold italic leading-none text-brand-red">DE CORPO E ALMA!</p>
        </aside>

        {(s.about || s.whatsapp) && (
          <footer className="px-1 pb-4 text-sm text-white/80">
            {s.whatsapp && <p>Fale com a diretoria: <a className="underline" href={`https://wa.me/55${s.whatsapp}`} rel="noopener noreferrer">WhatsApp</a></p>}
          </footer>
        )}
      </div>
    </main>
  );
}
