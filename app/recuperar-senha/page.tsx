"use client";
import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, Field, FormMessage, primaryBtn } from "@/components/AuthShell";
import { authErrorMessage } from "@/lib/validators";

export default function RecuperarSenha() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const email = String(new FormData(e.currentTarget).get("email")).trim().toLowerCase();
    setLoading(true);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/callback?next=/redefinir-senha`,
    });
    setLoading(false);
    if (error) return setError(authErrorMessage(error.message));
    setSent(true); // mesma resposta exista ou não o e-mail, para não revelar cadastros
  }

  return (
    <AuthShell title="Recuperar senha" subtitle="Enviamos um link para você criar uma nova senha.">
      {sent ? (
        <FormMessage kind="ok">Se este e-mail tiver cadastro, o link de recuperação chega em instantes. Confira também o spam.</FormMessage>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field id="email" name="email" label="E-mail do cadastro" type="email" autoComplete="email" required />
          {error && <FormMessage kind="error">{error}</FormMessage>}
          <button className={primaryBtn} disabled={loading}>{loading ? "Enviando..." : "Enviar link"}</button>
        </form>
      )}
      <Link href="/login" className="mt-4 block text-center text-sm underline">Voltar para Entrar</Link>
    </AuthShell>
  );
}
