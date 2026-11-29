"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/server";
import { getRole, MANAGERS } from "@/lib/admin";
import { isValidCPF, isValidEmail, isValidPhone, onlyDigits } from "@/lib/validators";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES = ["pending", "active", "overdue", "suspended"];
const msg = (k: "ok" | "erro", t: string) => `${k}=${encodeURIComponent(t)}`;

async function authorize() {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) redirect(`/admin?${msg("erro", "Você não tem permissão para esta ação.")}`);
  return me;
}
async function audit(actor: string, action: string, entity: string, entityId: string, details: object = {}) {
  await createServiceClient().from("audit_logs").insert({ actor_id: actor, action, entity, entity_id: entityId, details });
}

export async function setMemberStatus(formData: FormData) {
  const me = await authorize();
  const id = String(formData.get("memberId")); const status = String(formData.get("status"));
  if (!UUID.test(id) || !STATUSES.includes(status)) redirect(`/admin/socios?${msg("erro", "Dados inválidos.")}`);
  const db = createServiceClient();
  const { data: before } = await db.from("members").select("status").eq("id", id).single();
  const { error } = await db.from("members").update({ status }).eq("id", id);
  if (error) redirect(`/admin/socios/${id}?${msg("erro", "Não foi possível alterar a situação.")}`);
  await audit(me.userId, "member_status_changed", "members", id, { from: before?.status, to: status });
  revalidatePath("/admin/socios");
  redirect(`/admin/socios/${id}?${msg("ok", "Situação atualizada.")}`);
}

export async function updateMember(formData: FormData) {
  const me = await authorize();
  const id = String(formData.get("memberId"));
  const name = String(formData.get("name")).trim(); const cpf = onlyDigits(String(formData.get("cpf"))); const phone = onlyDigits(String(formData.get("phone")));
  if (!UUID.test(id)) redirect(`/admin/socios?${msg("erro", "Dados inválidos.")}`);
  const back = (k: "ok" | "erro", t: string) => redirect(`/admin/socios/${id}?${msg(k, t)}`);
  if (name.split(/\s+/).length < 2) back("erro", "Informe o nome completo.");
  if (!isValidCPF(cpf)) back("erro", "CPF inválido.");
  if (!isValidPhone(phone)) back("erro", "Telefone inválido.");
  const db = createServiceClient();
  const { data: m } = await db.from("members").select("user_id").eq("id", id).single();
  if (!m) back("erro", "Sócio não encontrado.");
  const { error } = await db.from("profiles").update({ full_name: name, cpf, phone }).eq("id", m!.user_id);
  if (error) back("erro", error.code === "23505" ? "Este CPF já está cadastrado em outro sócio." : "Não foi possível salvar.");
  await audit(me.userId, "member_updated", "members", id);
  revalidatePath("/admin/socios");
  back("ok", "Dados salvos.");
}

export async function createMember(formData: FormData) {
  const me = await authorize();
  const name = String(formData.get("name")).trim(); const cpf = onlyDigits(String(formData.get("cpf")));
  const phone = onlyDigits(String(formData.get("phone"))); const email = String(formData.get("email")).trim().toLowerCase();
  const active = formData.get("active") === "on";
  const fail = (t: string) => redirect(`/admin/socios/novo?${msg("erro", t)}`);
  if (name.split(/\s+/).length < 2) fail("Informe o nome completo.");
  if (!isValidCPF(cpf)) fail("CPF inválido.");
  if (!isValidPhone(phone)) fail("Telefone inválido.");
  if (!isValidEmail(email)) fail("E-mail inválido.");

  const db = createServiceClient();
  const created = await db.auth.admin.createUser({
    email, email_confirm: true, password: randomBytes(24).toString("base64url"),
    user_metadata: { full_name: name, cpf, phone },
  });
  if (created.error || !created.data.user) {
    const m = (created.error?.message ?? "").toLowerCase();
    fail(m.includes("already") ? "Este e-mail já tem cadastro." : "Não foi possível cadastrar. Verifique se o CPF já existe.");
  }
  const userId = created.data!.user!.id;
  const { data: member } = await db.from("members").select("id").eq("user_id", userId).single();
  if (active && member) await db.from("members").update({ status: "active" }).eq("id", member.id);

  // O sócio define a própria senha pelo link enviado por e-mail
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  await anon.auth.resetPasswordForEmail(email, { redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=/redefinir-senha` });

  await audit(me.userId, "member_created_manually", "members", member?.id ?? userId, { active });
  revalidatePath("/admin/socios");
  redirect(`/admin/socios/${member?.id}?${msg("ok", "Sócio cadastrado. Enviamos um e-mail para ele criar a senha.")}`);
}

export async function refreshOverdue() {
  const me = await authorize();
  const { data, error } = await createServiceClient().rpc("refresh_overdue");
  if (error) redirect(`/admin?${msg("erro", "Não foi possível atualizar agora.")}`);
  await audit(me.userId, "overdue_refreshed", "members", "-", { changed: data });
  revalidatePath("/admin");
  redirect(`/admin?${msg("ok", `${data} sócio(s) marcados como inadimplentes.`)}`);
}
