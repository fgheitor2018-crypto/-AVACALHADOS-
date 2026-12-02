import { getRole, MANAGERS } from "@/lib/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { Flash, Restricted } from "@/components/admin/ui";
import { Area, Check, DeleteBtn, ImageField, Submit, Text } from "@/components/admin/forms";
import { saveProduct, deleteProduct } from "../clube-actions";
import { brl } from "@/lib/format";
import { centsToInput } from "@/lib/money";

function ProductForm({ p }: { p?: any }) {
  const k = p?.id ?? "new";
  return (
    <form action={saveProduct} encType="multipart/form-data" className="mt-3 space-y-3">
      {p && <input type="hidden" name="id" value={p.id} />}
      <Text id={`n-${k}`} name="name" label="Nome do produto" defaultValue={p?.name} maxLength={100} />
      <Area id={`d-${k}`} name="description" label="Descrição (opcional)" defaultValue={p?.description ?? ""} rows={3} required={false} />
      <Text id={`s-${k}`} name="sizes" label="Tamanhos (ex.: P, M, G, GG)" required={false} defaultValue={p?.sizes} maxLength={60} />
      <div className="grid grid-cols-2 gap-3">
        <Text id={`p-${k}`} name="price" label="Preço normal (R$)" defaultValue={centsToInput(p?.price_cents)} inputMode="decimal" placeholder="80,00" />
        <Text id={`m-${k}`} name="member_price" label="Preço de sócio (R$)" required={false} defaultValue={centsToInput(p?.member_price_cents)} inputMode="decimal" placeholder="60,00" />
      </div>
      <Text id={`o-${k}`} name="position" label="Posição na vitrine (menor aparece primeiro)" type="number" required={false} defaultValue={p?.position ?? 0} />
      <ImageField id={`i-${k}`} label={p?.image_url ? "Trocar foto" : "Foto do produto"} />
      <Check id="active" label="Mostrar na loja" defaultChecked={p ? p.active : true} />
      <Submit>Salvar produto</Submit>
    </form>
  );
}

export default async function Produtos({ searchParams }: { searchParams: { ok?: string; erro?: string } }) {
  const me = await getRole();
  if (!me || !MANAGERS.includes(me.role)) return <Restricted />;
  const { data } = await createServerSupabase().from("products").select("*").order("position").order("created_at", { ascending: false });
  return (
    <main className="max-w-2xl">
      <h1 className="font-display text-4xl font-extrabold">Loja: produtos</h1>
      <p className="mt-1 text-sm text-white/70">O preço de sócio só aparece para quem está com a carteirinha ativa. O pedido é feito pelo WhatsApp da diretoria (configure em Ajustes).</p>
      <div className="mt-4"><Flash ok={searchParams.ok} erro={searchParams.erro} /></div>
      <details className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10" open={!data?.length}>
        <summary className="cursor-pointer font-display text-xl font-bold">Novo produto</summary><ProductForm />
      </details>
      <ul className="mt-5 space-y-3">
        {(data ?? []).map((p) => (
          <li key={p.id} className="rounded-xl bg-navy-800 p-4 ring-1 ring-white/10">
            <div className="flex items-start gap-3">
              {p.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.image_url} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.name}</p>
                <p className="text-sm text-white/70">{brl(p.price_cents)}{p.member_price_cents ? ` · sócio ${brl(p.member_price_cents)}` : ""} · {p.active ? "Na loja" : "Oculto"}</p>
              </div>
              <DeleteBtn action={deleteProduct} id={p.id} what={`produto ${p.name}`} />
            </div>
            <details className="mt-2"><summary className="cursor-pointer text-sm underline">Editar</summary><ProductForm p={p} /></details>
          </li>))}
      </ul>
    </main>
  );
}
