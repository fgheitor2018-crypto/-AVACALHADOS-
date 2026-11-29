// Cliente mínimo da API do Mercado Pago. SOMENTE servidor.
const BASE = "https://api.mercadopago.com";

export class MpError extends Error {
  constructor(message: string, public status: number, public body?: unknown) { super(message); }
}

export type MpPayment = {
  id: number;
  status: string;
  status_detail?: string;
  transaction_amount: number;
  external_reference?: string;
  date_of_expiration?: string;
  point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string; ticket_url?: string } };
};

function token() {
  const t = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!t) throw new Error("MERCADOPAGO_ACCESS_TOKEN não configurado");
  return t;
}

async function mp<T>(path: string, init: RequestInit & { idempotencyKey?: string } = {}): Promise<T> {
  const { idempotencyKey, ...rest } = init;
  const res = await fetch(BASE + path, {
    ...rest,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {}),
    },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new MpError(`Mercado Pago respondeu ${res.status}`, res.status, body);
  return body as T;
}

// Formato exigido pela API: yyyy-MM-dd'T'HH:mm:ss.SSS-03:00 (horário de Brasília)
export const toMpDate = (d: Date) => new Date(d.getTime() - 3 * 3600_000).toISOString().replace("Z", "-03:00");

export type CreatePixInput = {
  amountCents: number; description: string; externalReference: string; idempotencyKey: string;
  expiresAt: Date; notificationUrl?: string;
  payer: { email: string; firstName: string; lastName: string; cpf: string };
};

export function createPixPayment(i: CreatePixInput) {
  return mp<MpPayment>("/v1/payments", {
    method: "POST",
    idempotencyKey: i.idempotencyKey,
    body: JSON.stringify({
      transaction_amount: i.amountCents / 100,
      description: i.description,
      payment_method_id: "pix",
      external_reference: i.externalReference,
      date_of_expiration: toMpDate(i.expiresAt),
      ...(i.notificationUrl ? { notification_url: i.notificationUrl } : {}),
      payer: {
        email: i.payer.email, first_name: i.payer.firstName, last_name: i.payer.lastName,
        identification: { type: "CPF", number: i.payer.cpf },
      },
    }),
  });
}

// Usado pelo webhook (Etapa 6) para confirmar o pagamento direto na fonte
export const getPayment = (id: string | number) => mp<MpPayment>(`/v1/payments/${encodeURIComponent(String(id))}`);
