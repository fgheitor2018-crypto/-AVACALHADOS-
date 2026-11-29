-- Etapa 8: conteúdo do clube

alter table matches add column if not exists competition text;
comment on column matches.home_score is 'Gols do A.E. Avacalhados';
comment on column matches.away_score is 'Gols do adversário';

-- Comunicados só para quem está logado (sócios) e diretoria
drop policy if exists announcements_select on announcements;
create policy announcements_select on announcements for select
  using ((auth.uid() is not null and published) or is_admin());

create table banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  image_url text not null,
  link_url text,
  active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table app_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
create trigger trg_banners_updated before update on banners for each row execute function set_updated_at();
create trigger trg_app_settings_updated before update on app_settings for each row execute function set_updated_at();
alter table banners enable row level security;
alter table app_settings enable row level security;
create policy banners_select on banners for select using (active or is_admin());
create policy banners_write on banners for all using (has_role(array['superadmin','admin']::admin_role[]))
  with check (has_role(array['superadmin','admin']::admin_role[]));
create policy settings_select on app_settings for select using (true);
create policy settings_write on app_settings for all using (has_role(array['superadmin','admin']::admin_role[]))
  with check (has_role(array['superadmin','admin']::admin_role[]));
insert into app_settings (key, value) values
  ('club_name','A.E. Avacalhados'), ('tagline','Vista a camisa. Seja sócio.'), ('whatsapp',''), ('about','');

-- Imagens do clube: leitura pública; gravação só pelo servidor (sem policy de escrita)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('club-media', 'club-media', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
