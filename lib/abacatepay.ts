// Cliente mínimo da API v2 do Abacate Pay (checkout transparente Pix). SOMENTE servidor.
// Permissões da chave: TRANSPARENT:CREATE (criar) e CHECKOUT:READ (consultar).
// O ambiente (testes ou produção) é definido pela chave de API usada.
import type { Mapped } from "./mpStatus";

const BASE = "https://api.abacatepay.com/v2";

export class AbacateError extends Error {
  constructor(message: string, public status: number, public body?: unknown) { super(message); }
}

export type AbacatePix = {
  id: string; amount: number; status: string; devMode?: boolean;
  brCode: string; brCodeBase64: string; expiresAt?: string;
};

function apiKey() {
  const k = process.env.ABACATEPAY_API_KEY;
  if (!k) throw new Error("ABACATEPAY_API_KEY não configurada");
  return k;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init, cache: "no-store", signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json" },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || body?.error || body?.success === false) throw new AbacateError(`Abacate Pay respondeu ${res.status}`, res.status, body);
  return body.data as T;
}

export type CreateAbacatePixInput = {
  amountCents: number; expiresInSec: number; description: string; externalId: string;
  customer: { name: string; cellphone: string; email: string; taxId: string };
};

export const createAbacatePix = (i: CreateAbacatePixInput) =>
  call<AbacatePix>("/transparents/create", {
    method: "POST",
    body: JSON.stringify({
      method: "PIX",
      data: {
        amount: i.amountCents,           // centavos (mínimo 100)
        expiresIn: i.expiresInSec,       // segundos (mínimo 300)
        description: i.description,      // sem emoji ou caracteres especiais
        externalId: i.externalId,        // nosso id da cobrança
        // Para PIX, se customer for enviado, todos os campos são obrigatórios
        ...(i.customer.cellphone && i.customer.email && i.customer.taxId && i.customer.name ? { customer: i.customer } : {}),
        metadata: { externalId: i.externalId },
      },
    }),
  });

// Consulta direta na fonte: usada pelo servidor para confirmar o pagamento
export const checkAbacatePix = (id: string) =>
  call<{ id?: string; status: string; expiresAt?: string }>(`/transparents/check?id=${encodeURIComponent(id)}`);

export function mapAbacateStatus(status: string): Mapped {
  switch (status) {
    case "PAID": return "approved";
    case "PENDING": return "pending";
    case "EXPIRED": return "expired";
    case "CANCELLED": return "cancelled";
    default: return "ignore"; // REFUNDED e desconhecidos: a diretoria analisa
  }
}

export function toE164BR(phone: string | null | undefined): string {
  const d = (phone ?? "").replace(/\D/g, "");
  return d.length === 10 || d.length === 11 ? `+55${d}` : d ? `+${d}` : "";
}

export const stripDataUrl = (b64: string | null | undefined) => (b64 ?? "").replace(/^data:image\/\w+;base64,/, "");
