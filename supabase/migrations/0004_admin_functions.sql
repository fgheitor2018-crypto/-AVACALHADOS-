-- Etapa 7: estatísticas do painel e rotina de inadimplência

create or replace function admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m0 date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date; res jsonb;
begin
  if not is_admin() then raise exception 'not authorized'; end if;
  select jsonb_build_object(
    'members_total',     (select count(*) from members),
    'members_active',    (select count(*) from members where status = 'active'),
    'members_overdue',   (select count(*) from members where status = 'overdue'),
    'members_pending',   (select count(*) from members where status = 'pending'),
    'members_suspended', (select count(*) from members where status = 'suspended'),
    'new_members_30d',   (select count(*) from members where created_at > now() - interval '30 days'),
    'received_total_cents', (select coalesce(sum(amount_cents), 0) from payments where status = 'approved'),
    'received_month_cents', (select coalesce(sum(amount_cents), 0) from payments
                              where status = 'approved' and (approved_at at time zone 'America/Sao_Paulo')::date >= m0),
    'invoices_pending',  (select count(*) from monthly_invoices where status = 'pending' and reference_month = m0),
    'duplicates',        (select count(*) from payments where is_duplicate),
    'monthly', (select coalesce(jsonb_agg(jsonb_build_object('month', to_char(d, 'YYYY-MM'), 'cents', coalesce(s.c, 0)) order by d), '[]'::jsonb)
                from generate_series(m0 - interval '5 months', m0, interval '1 month') d
                left join (select date_trunc('month', approved_at at time zone 'America/Sao_Paulo')::date mm, sum(amount_cents) c
                           from payments where status = 'approved' group by 1) s on s.mm = d::date)
  ) into res;
  return res;
end $$;
revoke all on function admin_dashboard() from public, anon;
grant execute on function admin_dashboard() to authenticated;

-- Sócio ativo sem mensalidade do mês paga depois do dia 10 vira inadimplente
create or replace function refresh_overdue() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; today date := (now() at time zone 'America/Sao_Paulo')::date; m0 date := date_trunc('month', today)::date;
begin
  update members m set status = 'overdue'
  where m.status = 'active' and today > m0 + 9
    and not exists (select 1 from monthly_invoices i where i.member_id = m.id and i.reference_month = m0 and i.status = 'approved');
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function refresh_overdue() from public, anon, authenticated;
grant execute on function refresh_overdue() to service_role;
