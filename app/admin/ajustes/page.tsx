import { getRole, MANAGERS } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Flash, Restricted } from "@/components/admin/ui";
import { Submit, Text } from "@/components/admin/forms";
import { saveSettings } from "../clube-actions";

export default async function Ajustes({ searchParams }: { searchParams: { ok?: string; erro?: string } }) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  const { data } = await createServerSupabase().from("app_settings").select("key,value");
  const s = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  return (
    <main className="max-w-md">
      <h1 className="font-display text-4xl font-extrabold">Informações do aplicativo</h1>
      <div className="mt-4"><Flash ok={searchParams.ok} erro={searchParams.erro} /></div>
      <form action={saveSettings} className="space-y-3">
        <Text id="club_name" label="Nome do clube" defaultValue={s.club_name} maxLength={80} />
        <Text id="tagline" label="Frase da tela inicial" defaultValue={s.tagline} required={false} maxLength={120} />
        <Text id="whatsapp" label="WhatsApp da diretoria (DDD + número)" defaultValue={s.whatsapp} required={false} inputMode="numeric" />
        <div><label htmlFor="about" className="mb-1 block text-sm font-semibold">Sobre o clube</label>
          <textarea id="about" name="about" rows={4} defaultValue={s.about} maxLength={1000} className="w-full rounded-lg border border-white/25 bg-navy-900 px-3 py-2" /></div>
        <Submit>Salvar informações</Submit>
      </form>
    </main>
  );
}
