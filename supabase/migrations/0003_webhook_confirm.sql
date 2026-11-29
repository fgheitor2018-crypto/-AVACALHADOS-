-- Etapa 6: confirmação atômica de pagamento + marcação de duplicados

alter table payments add column if not exists is_duplicate boolean not null default false;
drop index if exists one_approved_payment_per_invoice;
create unique index one_approved_payment_per_invoice on payments (invoice_id)
  where status = 'approved' and not is_duplicate;

create or replace function confirm_payment(p_payment_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare pay payments%rowtype; dup boolean;
begin
  select * into pay from payments where id = p_payment_id for update;
  if not found then return 'not_found'; end if;
  if pay.status = 'approved' then return 'already_approved'; end if;

  perform 1 from monthly_invoices where id = pay.invoice_id for update;
  select exists (select 1 from payments
    where invoice_id = pay.invoice_id and status = 'approved' and not is_duplicate and id <> pay.id) into dup;

  if dup then
    -- dinheiro recebido duas vezes para a mesma mensalidade: registra e sinaliza para a diretoria
    update payments set status = 'approved', is_duplicate = true, approved_at = now() where id = pay.id;
    insert into audit_logs (action, entity, entity_id, details)
    values ('duplicate_payment', 'payments', pay.id::text,
            jsonb_build_object('invoice_id', pay.invoice_id, 'mp_payment_id', pay.mp_payment_id));
    return 'duplicate';
  end if;

  update payments set status = 'approved', approved_at = now() where id = pay.id;
  update monthly_invoices set status = 'approved' where id = pay.invoice_id;
  update members set status = 'active' where id = pay.member_id and status <> 'suspended';
  insert into audit_logs (action, entity, entity_id, details)
  values ('payment_approved', 'payments', pay.id::text,
          jsonb_build_object('invoice_id', pay.invoice_id, 'mp_payment_id', pay.mp_payment_id, 'amount_cents', pay.amount_cents));
  return 'approved';
end $$;

revoke all on function confirm_payment(uuid) from public, anon, authenticated;
grant execute on function confirm_payment(uuid) to service_role;
