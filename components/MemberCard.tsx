import Image from "next/image";

const STATUS: Record<string, { label: string; cls: string }> = {
  active: { label: "Ativo", cls: "bg-emerald-500 text-white" },
  pending: { label: "Mensalidade pendente", cls: "bg-amber-400 text-navy-900" },
  overdue: { label: "Inadimplente", cls: "bg-brand-red text-white" },
  suspended: { label: "Suspenso", cls: "bg-zinc-500 text-white" },
};

type Props = {
  name: string; number: number; joinedAt: string; status: string;
  photoUrl: string | null; qrDataUrl: string;
};

export function MemberCard({ name, number, joinedAt, status, photoUrl, qrDataUrl }: Props) {
  const st = STATUS[status] ?? STATUS.pending;
  const joined = new Date(joinedAt + "T12:00:00").toLocaleDateString("pt-BR");
  return (
    <article aria-label="Carteirinha de sócio"
      className={`relative mx-auto w-full max-w-sm overflow-hidden rounded-3xl bg-gradient-to-b from-navy-700 to-navy-900 shadow-2xl ring-1 ring-white/20 ${status === "active" ? "" : "saturate-50"}`}>
      <div aria-hidden className="absolute -right-20 -top-10 h-56 w-56 rotate-12 bg-brand-red/90" />
      <header className="relative flex items-center gap-3 p-5">
        <Image src="/escudo.jpg" alt="" width={64} height={64} className="h-16 w-16 rounded-xl" />
        <div className="leading-none">
          <p className="font-display text-2xl font-extrabold">A.E. AVACALHADOS</p>
          <p className="mt-1 text-sm font-semibold">Sócio-Torcedor Oficial</p>
        </div>
      </header>
      <div className="relative flex items-center gap-4 px-5">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt={`Foto de ${name}`} className="h-28 w-24 rounded-xl object-cover ring-2 ring-white" />
        ) : (
          <div className="flex h-28 w-24 items-center justify-center rounded-xl bg-navy-900 text-center text-xs ring-2 ring-white/40">Sem foto</div>
        )}
        <div className="min-w-0">
          <p className="font-display text-3xl font-extrabold leading-tight break-words">{name}</p>
          <p className="mt-1 text-sm text-white/80">Sócio nº <strong className="text-base text-white">{String(number).padStart(5, "0")}</strong></p>
          <p className="text-sm text-white/80">Sócio desde {joined}</p>
        </div>
      </div>
      <div className="relative mt-4 px-5">
        <span className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${st.cls}`}>{st.label}</span>
      </div>
      <footer className="relative mt-4 flex flex-col items-center bg-white p-5 text-navy-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUrl} alt="QR Code da carteirinha" className="h-40 w-40" />
        <p className="mt-2 text-xs font-semibold">Apresente este código na entrada</p>
      </footer>
    </article>
  );
}
