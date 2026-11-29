import Image from "next/image";
import Link from "next/link";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center gap-3" aria-label="Voltar para o início">
          <Image src="/escudo.jpg" alt="" width={56} height={56} className="h-14 w-14 rounded-lg" />
          <span className="font-display text-2xl font-bold leading-none">A.E. Avacalhados</span>
        </Link>
        <h1 className="font-display text-4xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 text-white/75">{subtitle}</p>}
        <div className="mt-6 rounded-2xl bg-navy-800 p-5 ring-1 ring-white/10">{children}</div>
      </div>
    </main>
  );
}

export function Field(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const { label, hint, id, ...rest } = props;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <input id={id} {...rest}
        className="w-full rounded-lg border border-white/25 bg-navy-900 px-3 py-3 text-base placeholder:text-white/40 focus:border-white" />
      {hint && <p className="mt-1 text-xs text-white/60">{hint}</p>}
    </div>
  );
}

export function FormMessage({ kind, children }: { kind: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p role={kind === "error" ? "alert" : "status"}
      className={`rounded-lg px-3 py-2 text-sm ${kind === "error" ? "bg-brand-red/25 text-white ring-1 ring-brand-red" : "bg-white/10 text-white"}`}>
      {children}
    </p>
  );
}

export const primaryBtn =
  "w-full rounded-lg bg-brand-red px-5 py-3 font-display text-xl font-bold text-white hover:bg-brand-redDark disabled:opacity-60";
