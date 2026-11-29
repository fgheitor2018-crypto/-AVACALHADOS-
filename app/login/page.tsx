"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, Field, FormMessage, primaryBtn } from "@/components/AuthShell";
import { authErrorMessage } from "@/lib/validators";

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    setLoading(true);
    const { error } = await createClient().auth.signInWithPassword({
      email: String(f.get("email")).trim().toLowerCase(),
      password: String(f.get("password")),
    });
    setLoading(false);
    if (error) return setError(authErrorMessage(error.message));
    const next = new URLSearchParams(location.search).get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/painel");
    router.refresh();
  }

  return (
    <AuthShell title="Entrar" subtitle="Acesse sua carteirinha e sua mensalidade.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field id="email" name="email" label="E-mail" type="email" autoComplete="email" required />
        <Field id="password" name="password" label="Senha" type="password" autoComplete="current-password" required />
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <button className={primaryBtn} disabled={loading}>{loading ? "Entrando..." : "Entrar"}</button>
      </form>
      <div className="mt-4 flex justify-between text-sm">
        <Link href="/recuperar-senha" className="underline">Esqueci a senha</Link>
        <Link href="/cadastro" className="font-semibold underline">Quero ser sócio</Link>
      </div>
    </AuthShell>
  );
}
