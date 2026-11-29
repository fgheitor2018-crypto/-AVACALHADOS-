-- Etapa 10: rotinas automáticas (já aplicada no projeto Socio)
create extension if not exists pg_cron;
select cron.schedule('avacalhados-refresh-overdue', '0 9 * * *', $$select public.refresh_overdue()$$);
select cron.schedule('avacalhados-expire-pix', '*/15 * * * *',
  $$update public.payments set status = 'expired' where status = 'pending' and expires_at is not null and expires_at < now()$$);
