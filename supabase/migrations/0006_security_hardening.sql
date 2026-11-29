-- Etapa 9: endurecimento após verificação de segurança
alter function public.set_updated_at() set search_path = public;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
revoke all on function public.validate_member_card(uuid) from public, anon;
grant execute on function public.validate_member_card(uuid) to authenticated;
-- Gatilho antigo que duplicava o cadastro do perfil (existia no projeto antes do esquema novo)
drop trigger if exists on_signup on auth.users;
