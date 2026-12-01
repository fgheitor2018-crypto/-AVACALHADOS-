-- Provedor de pagamento da cobrança. mp_payment_id guarda o id do provedor (Mercado Pago ou Abacate Pay).
alter table payments add column if not exists provider text not null default 'mercadopago'
  check (provider in ('mercadopago','abacatepay'));
