"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export function AvatarUpload({ userId, hasPhoto }: { userId: string; hasPhoto: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg("");
    const ext = TYPES[file.type];
    if (!ext) return setMsg("Use uma foto JPG, PNG ou WebP.");
    if (file.size > 2 * 1024 * 1024) return setMsg("A foto deve ter até 2 MB.");
    setBusy(true);
    const supabase = createClient();
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    const up = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (up.error) { setBusy(false); return setMsg("Não foi possível enviar a foto. Tente de novo."); }
    const upd = await supabase.from("profiles").update({ avatar_url: path }).eq("id", userId);
    setBusy(false);
    if (upd.error) return setMsg("A foto foi enviada, mas não foi salva no perfil. Tente de novo.");
    router.refresh();
  }

  return (
    <div className="mt-4 text-center">
      <label className="inline-block cursor-pointer rounded-lg border-2 border-white px-4 py-2 font-display text-lg font-bold hover:bg-white/10 focus-within:outline focus-within:outline-2 focus-within:outline-white">
        {busy ? "Enviando..." : hasPhoto ? "Trocar foto" : "Adicionar foto"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onChange} disabled={busy} />
      </label>
      {msg && <p role="alert" className="mt-2 text-sm text-white">{msg}</p>}
    </div>
  );
}
