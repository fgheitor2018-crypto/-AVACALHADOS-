"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, Field, FormMessage, primaryBtn } from "@/components/AuthShell";
import { authErrorMessage } from "@/lib/validators";

export default function RedefinirSenha() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password.length < 8) return setError("A senha precisa ter pelo menos 8 caracteres.");
    if (password !== String(f.get("confirm"))) return setError("As senhas não são iguais.");
    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (error) return setError(authErrorMessage(error.message));
    router.replace("/painel");
    router.refresh();
  }

  return (
    <AuthShell title="Nova senha" subtitle="Escolha uma senha nova para sua conta.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field id="password" name="password" label="Nova senha" type="password" autoComplete="new-password" hint="Mínimo de 8 caracteres." required />
        <Field id="confirm" name="confirm" label="Repita a nova senha" type="password" autoComplete="new-password" required />
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <button className={primaryBtn} disabled={loading}>{loading ? "Salvando..." : "Salvar nova senha"}</button>
      </form>
    </AuthShell>
  );
}
