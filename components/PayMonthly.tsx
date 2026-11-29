"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { brl } from "@/lib/format";

type Charge = { paymentId: string; amountCents: number; status: string; expiresAt: string | null; qrCode: string | null; qrBase64: string | null };

export function PayMonthly({ amountCents }: { amountCents: number }) {
  const router = useRouter();
  const [charge, setCharge] = useState<Charge | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "pending" | "approved" | "expired">("idle");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => () => clearInterval(timer.current), []);

  function watch(c: Charge) {
    clearInterval(timer.current);
    timer.current = setInterval(async () => {
      if (c.expiresAt && new Date(c.expiresAt) < new Date()) { clearInterval(timer.current); return setState("expired"); }
      const r = await fetch(`/api/pagamentos/${c.paymentId}`, { cache: "no-store" }).catch(() => null);
      if (!r?.ok) return;
      const { status } = await r.json();
      if (status === "approved") { clearInterval(timer.current); setState("approved"); router.refresh(); }
      else if (status === "expired" || status === "cancelled" || status === "rejected") { clearInterval(timer.current); setState("expired"); }
    }, 5000);
  }

  async function start() {
    setError(""); setState("loading");
    const r = await fetch("/api/pagamentos/pix", { method: "POST" }).catch(() => null);
    const body = await r?.json().catch(() => null);
    if (!r || !r.ok) { setState("idle"); return setError(body?.error ?? "Sem conexão. Tente de novo."); }
    setCharge(body); setState("pending"); watch(body);
  }

  async function copy() {
    if (!charge?.qrCode) return;
    try { await navigator.clipboard.writeText(charge.qrCode); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    catch { setError("Não foi possível copiar. Selecione o código e copie manualmente."); }
  }

  if (state === "approved")
    return <p role="status" className="rounded-xl bg-emerald-600 p-4 font-semibold">Pagamento confirmado. Obrigado por ser sócio!</p>;

  return (
    <section aria-labelledby="pay-title" className="rounded-2xl bg-navy-800 p-5 ring-1 ring-white/10">
      <h2 id="pay-title" className="font-display text-2xl font-bold">Mensalidade de {brl(amountCents)}</h2>
      {(state === "idle" || state === "expired") && (
        <>
          {state === "expired" && <p className="mt-2 text-sm">Esse Pix venceu. Gere um novo para pagar.</p>}
          <button onClick={start} className="mt-3 w-full rounded-lg bg-brand-red px-5 py-3 font-display text-xl font-bold hover:bg-brand-redDark">
            Pagar mensalidade com Pix
          </button>
        </>
      )}
      {state === "loading" && <p className="mt-3" role="status">Gerando seu Pix...</p>}
      {state === "pending" && charge && (
        <div className="mt-3">
          {charge.qrBase64 && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`data:image/png;base64,${charge.qrBase64}`} alt="QR Code Pix da mensalidade" className="mx-auto h-52 w-52 rounded-lg bg-white p-2" />
          )}
          <label htmlFor="copia" className="mt-3 block text-sm font-semibold">Pix copia e cola</label>
          <textarea id="copia" readOnly value={charge.qrCode ?? ""} rows={3}
            className="mt-1 w-full rounded-lg border border-white/25 bg-navy-900 p-2 text-xs" onFocus={(e) => e.currentTarget.select()} />
          <button onClick={copy} className="mt-2 w-full rounded-lg bg-white px-5 py-2 font-display text-lg font-bold text-navy-900">
            {copied ? "Código copiado" : "Copiar código"}
          </button>
          <p role="status" className="mt-3 text-sm text-white/80">Aguardando o pagamento. Esta tela confirma sozinha quando o Pix for recebido.</p>
        </div>
      )}
      {error && <p role="alert" className="mt-3 rounded-lg bg-brand-red/25 px-3 py-2 text-sm ring-1 ring-brand-red">{error}</p>}
    </section>
  );
}
