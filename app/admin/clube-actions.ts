"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getRole, MANAGERS } from "@/lib/admin";
import { parseBRL } from "@/lib/money";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const go = (path: string, k: "ok" | "erro", t: string): never => redirect(`${path}?${k}=${encodeURIComponent(t)}`);

async function authorize(path: string) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) go("/admin", "erro", "Você não tem permissão para esta ação.");
  return me!;
}
const audit = (actor: string, action: string, entity: string, entityId: string) =>
  createServiceClient().from("audit_logs").insert({ actor_id: actor, action, entity, entity_id: entityId });

const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const idOf = (f: FormData) => { const v = String(f.get("id") ?? ""); return UUID.test(v) ? v : null; };

function sniff(b: Uint8Array): "jpg" | "png" | "webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  return null;
}
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

// Retorna a URL pública, null (sem arquivo) ou lança mensagem de erro
async function uploadImage(f: FormData, folder: string): Promise<string | null> {
  const file = f.get("image");
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > 3 * 1024 * 1024) throw new Error("A imagem deve ter até 3 MB.");
  const buf = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(buf);
  if (!kind) throw new Error("Use uma imagem JPG, PNG ou WebP.");
  const db = createServiceClient();
  const path = `${folder}/${randomUUID()}.${kind}`;
  const up = await db.storage.from("club-media").upload(path, buf, { contentType: MIME[kind] });
  if (up.error) throw new Error("Não foi possível enviar a imagem.");
  return db.storage.from("club-media").getPublicUrl(path).data.publicUrl;
}
const safeUpload = async (f: FormData, folder: string, back: string) => {
  try { return await uploadImage(f, folder); } catch (e) { return go(back, "erro", (e as Error).message); }
};

// ---------- Notícias ----------
export async function saveNews(f: FormData) {
  const P = "/admin/noticias"; const me = await authorize(P);
  const id = idOf(f); const title = text(f, "title", 150); const body = text(f, "body", 10000);
  if (!title || !body) go(P, "erro", "Preencha o título e o texto.");
  const image = await safeUpload(f, "news", P);
  const row: Record<string, unknown> = { title, body, published: f.get("published") === "on", ...(image && { image_url: image }) };
  const db = createServiceClient();
  const r = id ? await db.from("news").update(row).eq("id", id).select("id").single()
               : await db.from("news").insert({ ...row, author_id: me.userId }).select("id").single();
  if (r.error) go(P, "erro", "Não foi possível salvar a notícia.");
  await audit(me.userId, id ? "news_updated" : "news_created", "news", r.data!.id);
  revalidatePath("/"); revalidatePath("/noticias"); revalidatePath(P);
  go(P, "ok", row.published ? "Notícia salva e publicada." : "Notícia salva como rascunho.");
}
export async function deleteNews(f: FormData) {
  const P = "/admin/noticias"; const me = await authorize(P); const id = idOf(f);
  if (id) { await createServiceClient().from("news").delete().eq("id", id); await audit(me.userId, "news_deleted", "news", id); }
  revalidatePath("/"); revalidatePath("/noticias"); go(P, "ok", "Notícia excluída.");
}

// ---------- Jogos ----------
const intOrNull = (v: string) => (v === "" ? null : /^\d{1,2}$/.test(v) ? Number(v) : NaN);
export async function saveMatch(f: FormData) {
  const P = "/admin/jogos"; const me = await authorize(P);
  const id = idOf(f); const opponent = text(f, "opponent", 80); const kick = text(f, "kickoff", 16);
  if (!opponent || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(kick)) go(P, "erro", "Informe o adversário e a data e hora do jogo.");
  const hs = intOrNull(text(f, "home_score", 2)); const as = intOrNull(text(f, "away_score", 2));
  if (Number.isNaN(hs) || Number.isNaN(as) || (hs === null) !== (as === null)) go(P, "erro", "Informe os dois placares (de 0 a 99) ou deixe os dois em branco.");
  const row = {
    opponent, venue: text(f, "venue", 120) || null, competition: text(f, "competition", 80) || null,
    kickoff_at: new Date(`${kick}:00-03:00`).toISOString(), is_home: f.get("is_home") === "home", home_score: hs, away_score: as,
  };
  const db = createServiceClient();
  const r = id ? await db.from("matches").update(row).eq("id", id).select("id").single() : await db.from("matches").insert(row).select("id").single();
  if (r.error) go(P, "erro", "Não foi possível salvar a partida.");
  await audit(me.userId, id ? "match_updated" : "match_created", "matches", r.data!.id);
  revalidatePath("/"); revalidatePath("/jogos"); revalidatePath(P);
  go(P, "ok", "Partida salva.");
}
export async function deleteMatch(f: FormData) {
  const P = "/admin/jogos"; const me = await authorize(P); const id = idOf(f);
  if (id) { await createServiceClient().from("matches").delete().eq("id", id); await audit(me.userId, "match_deleted", "matches", id); }
  revalidatePath("/"); revalidatePath("/jogos"); go(P, "ok", "Partida excluída.");
}

// ---------- Comunicados ----------
export async function saveAnnouncement(f: FormData) {
  const P = "/admin/comunicados"; const me = await authorize(P);
  const id = idOf(f); const title = text(f, "title", 150); const body = text(f, "body", 5000);
  if (!title || !body) go(P, "erro", "Preencha o título e a mensagem.");
  const row = { title, body, published: f.get("published") === "on" };
  const db = createServiceClient();
  const r = id ? await db.from("announcements").update(row).eq("id", id).select("id").single()
               : await db.from("announcements").insert({ ...row, author_id: me.userId }).select("id").single();
  if (r.error) go(P, "erro", "Não foi possível salvar o comunicado.");
  await audit(me.userId, id ? "announcement_updated" : "announcement_created", "announcements", r.data!.id);
  revalidatePath("/painel"); revalidatePath(P);
  go(P, "ok", "Comunicado salvo.");
}
export async function deleteAnnouncement(f: FormData) {
  const P = "/admin/comunicados"; const me = await authorize(P); const id = idOf(f);
  if (id) { await createServiceClient().from("announcements").delete().eq("id", id); await audit(me.userId, "announcement_deleted", "announcements", id); }
  revalidatePath("/painel"); go(P, "ok", "Comunicado excluído.");
}

// ---------- Banners ----------
export async function saveBanner(f: FormData) {
  const P = "/admin/banners"; const me = await authorize(P);
  const id = idOf(f); const title = text(f, "title", 100); const link = text(f, "link_url", 300);
  if (!title) go(P, "erro", "Informe um título para o banner.");
  if (link && !(/^https:\/\//.test(link) || (link.startsWith("/") && !link.startsWith("//")))) go(P, "erro", "O link deve começar com https:// ou com /.");
  const image = await safeUpload(f, "banners", P);
  if (!id && !image) go(P, "erro", "Escolha a imagem do banner.");
  const row: Record<string, unknown> = { title, link_url: link || null, active: f.get("active") === "on", position: Number(f.get("position")) || 0, ...(image && { image_url: image }) };
  const db = createServiceClient();
  const r = id ? await db.from("banners").update(row).eq("id", id).select("id").single() : await db.from("banners").insert(row).select("id").single();
  if (r.error) go(P, "erro", "Não foi possível salvar o banner.");
  await audit(me.userId, id ? "banner_updated" : "banner_created", "banners", r.data!.id);
  revalidatePath("/"); revalidatePath(P);
  go(P, "ok", "Banner salvo.");
}
export async function deleteBanner(f: FormData) {
  const P = "/admin/banners"; const me = await authorize(P); const id = idOf(f);
  if (id) { await createServiceClient().from("banners").delete().eq("id", id); await audit(me.userId, "banner_deleted", "banners", id); }
  revalidatePath("/"); go(P, "ok", "Banner excluído.");
}

// ---------- Informações do aplicativo ----------
export async function saveSettings(f: FormData) {
  const P = "/admin/ajustes"; const me = await authorize(P);
  const vals = { club_name: text(f, "club_name", 80), tagline: text(f, "tagline", 120), whatsapp: text(f, "whatsapp", 20).replace(/\D/g, ""), about: text(f, "about", 1000) };
  if (!vals.club_name) go(P, "erro", "O nome do clube não pode ficar vazio.");
  const { error } = await createServiceClient().from("app_settings").upsert(Object.entries(vals).map(([key, value]) => ({ key, value })));
  if (error) go(P, "erro", "Não foi possível salvar.");
  await audit(me.userId, "settings_updated", "app_settings", "-");
  revalidatePath("/"); go(P, "ok", "Informações salvas.");
}

// ---------- Loja ----------
export async function saveProduct(f: FormData) {
  const P = "/admin/produtos"; const me = await authorize(P);
  const id = idOf(f); const name = text(f, "name", 100);
  if (!name) go(P, "erro", "Informe o nome do produto.");
  const price = parseBRL(text(f, "price", 20));
  if (price === null) go(P, "erro", "Informe um preço válido, como 80,00.");
  const mpRaw = text(f, "member_price", 20);
  const memberPrice = mpRaw ? parseBRL(mpRaw) : null;
  if (mpRaw && memberPrice === null) go(P, "erro", "O preço de sócio é inválido.");
  if (memberPrice !== null && memberPrice > price!) go(P, "erro", "O preço de sócio não pode ser maior que o preço normal.");
  const image = await safeUpload(f, "products", P);
  const row: Record<string, unknown> = {
    name, description: text(f, "description", 1000) || null, sizes: text(f, "sizes", 60) || null,
    price_cents: price, member_price_cents: memberPrice, active: f.get("active") === "on",
    position: Number(f.get("position")) || 0, ...(image && { image_url: image }),
  };
  const db = createServiceClient();
  const r = id ? await db.from("products").update(row).eq("id", id).select("id").single() : await db.from("products").insert(row).select("id").single();
  if (r.error) go(P, "erro", "Não foi possível salvar o produto.");
  await audit(me.userId, id ? "product_updated" : "product_created", "products", r.data!.id);
  revalidatePath("/loja"); revalidatePath(P);
  go(P, "ok", "Produto salvo.");
}
export async function deleteProduct(f: FormData) {
  const P = "/admin/produtos"; const me = await authorize(P); const id = idOf(f);
  if (id) { await createServiceClient().from("products").delete().eq("id", id); await audit(me.userId, "product_deleted", "products", id); }
  revalidatePath("/loja"); go(P, "ok", "Produto excluído.");
}
