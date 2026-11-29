-- Etapa 4: bucket privado de fotos + travas de colunas

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy avatars_select on storage.objects for select
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy avatars_insert on storage.objects for insert
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete on storage.objects for delete
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Sócio só pode alterar telefone e foto; CPF e nome ficam com a diretoria (via servidor)
revoke update on public.profiles from authenticated;
grant update (phone, avatar_url) on public.profiles to authenticated;
-- Status e plano só mudam por admin (a policy já exige); número e token nunca mudam por aqui
revoke update on public.members from authenticated;
grant update (status, plan_id) on public.members to authenticated;
