"use client";
import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, Field, FormMessage, primaryBtn } from "@/components/AuthShell";
import { authErrorMessage, isValidCPF, isValidEmail, isValidPhone, onlyDigits } from "@/lib/validators";

export default function Cadastro() {
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim();
    const cpf = onlyDigits(String(f.get("cpf")));
    const phone = onlyDigits(String(f.get("phone")));
    const email = String(f.get("email")).trim().toLowerCase();
    const password = String(f.get("password"));
    if (name.split(/\s+/).length < 2) return setError("Informe seu nome completo.");
    if (!isValidCPF(cpf)) return setError("CPF inválido. Confira os 11 números.");
    if (!isValidPhone(phone)) return setError("Telefone inválido. Use DDD + número.");
    if (!isValidEmail(email)) return setError("E-mail inválido.");
    if (password.length < 8) return setError("A senha precisa ter pelo menos 8 caracteres.");
    if (password !== String(f.get("confirm"))) return setError("As senhas não são iguais.");

    setLoading(true);
    const { error } = await createClient().auth.signUp({
      email, password,
      options: { data: { full_name: name, cpf, phone }, emailRedirectTo: `${location.origin}/auth/callback?next=/painel` },
    });
    setLoading(false);
    if (error) return setError(authErrorMessage(error.message));
    setDone(true);
  }

  if (done)
    return (
      <AuthShell title="Quase lá" subtitle="Falta confirmar seu e-mail.">
        <FormMessage kind="ok">Enviamos um link de confirmação. Abra o e-mail e toque no link para ativar seu acesso.</FormMessage>
        <Link href="/login" className="mt-4 block text-center underline">Ir para Entrar</Link>
      </AuthShell>
    );

  return (
    <AuthShell title="Quero ser sócio" subtitle="Crie sua conta de sócio-torcedor.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field id="name" name="name" label="Nome completo" autoComplete="name" required />
        <Field id="cpf" name="cpf" label="CPF" inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" required />
        <Field id="phone" name="phone" label="Telefone com DDD" type="tel" inputMode="tel" autoComplete="tel" required />
        <Field id="email" name="email" label="E-mail" type="email" autoComplete="email" required />
        <Field id="password" name="password" label="Senha" type="password" autoComplete="new-password" hint="Mínimo de 8 caracteres." required />
        <Field id="confirm" name="confirm" label="Repita a senha" type="password" autoComplete="new-password" required />
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <button className={primaryBtn} disabled={loading}>{loading ? "Criando conta..." : "Criar conta"}</button>
      </form>
      <p className="mt-4 text-center text-sm">Já é sócio? <Link href="/login" className="font-semibold underline">Entrar</Link></p>
    </AuthShell>
  );
}
