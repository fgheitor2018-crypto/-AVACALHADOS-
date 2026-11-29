-- A.E. Avacalhados - schema base (Etapa 3)
create type member_status as enum ('pending','active','overdue','suspended');
create type payment_status as enum ('pending','approved','rejected','expired','cancelled');
create type admin_role as enum ('superadmin','admin','financeiro');

create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  cpf text not null unique check (cpf ~ '^[0-9]{11}$'),
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role admin_role not null,
  created_at timestamptz not null default now()
);

create table membership_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  amount_cents integer not null check (amount_cents > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into membership_plans (name, amount_cents) values ('Sócio-Torcedor', 1000);

create table members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references profiles(id) on delete cascade,
  member_number bigint generated always as identity unique,
  card_token uuid not null unique default gen_random_uuid(), -- usado no QR Code (nao previsivel, sem dados pessoais)
  plan_id uuid references membership_plans(id),
  status member_status not null default 'pending',
  joined_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on members (status);

create table monthly_invoices (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  reference_month date not null check (reference_month = date_trunc('month', reference_month)::date),
  amount_cents integer not null check (amount_cents > 0),
  due_date date not null,
  status payment_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, reference_month)
);
create index on monthly_invoices (status, due_date);

create table payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references monthly_invoices(id) on delete restrict,
  member_id uuid not null references members(id) on delete restrict,
  mp_payment_id text unique,             -- identificador da transacao no Mercado Pago
  idempotency_key text not null unique,
  amount_cents integer not null check (amount_cents > 0),
  status payment_status not null default 'pending',
  pix_qr_code text,
  pix_qr_base64 text,
  expires_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on payments (member_id);
create index on payments (invoice_id);
create index on payments (status);
-- impede duas cobrancas aprovadas para a mesma mensalidade
create unique index one_approved_payment_per_invoice on payments (invoice_id) where status = 'approved';

create table payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  mp_event_id text unique,               -- idempotencia do webhook
  mp_payment_id text,
  payload jsonb not null,
  signature_valid boolean not null default false,
  processed boolean not null default false,
  error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);
create index on payment_webhook_events (mp_payment_id);

create table news (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text not null, image_url text,
  published boolean not null default false,
  author_id uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table matches (
  id uuid primary key default gen_random_uuid(),
  opponent text not null, venue text, kickoff_at timestamptz not null,
  home_score integer, away_score integer, is_home boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on matches (kickoff_at);
create table announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text not null,
  published boolean not null default true,
  author_id uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null, entity text, entity_id text, details jsonb,
  created_at timestamptz not null default now()
);
create index on audit_logs (created_at desc);

do $$ declare t text; begin
  foreach t in array array['profiles','membership_plans','members','monthly_invoices','payments','news','matches','announcements'] loop
    execute format('create trigger trg_%1$s_updated before update on %1$s for each row execute function set_updated_at()', t);
  end loop;
end $$;

-- Cria perfil + sócio pendente no cadastro (dados vem de raw_user_meta_data)
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare p uuid;
begin
  insert into profiles (id, full_name, cpf, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', regexp_replace(new.raw_user_meta_data->>'cpf','\D','','g'), new.raw_user_meta_data->>'phone');
  select id into p from membership_plans where active order by created_at limit 1;
  insert into members (user_id, plan_id) values (new.id, p);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Helpers de permissao
create or replace function has_role(roles admin_role[]) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_roles where user_id = auth.uid() and role = any(roles));
$$;
create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select has_role(array['superadmin','admin','financeiro']::admin_role[]);
$$;

-- Validacao da carteirinha pelo QR: devolve apenas o minimo, somente para diretoria
create or replace function validate_member_card(token uuid)
returns table (full_name text, member_number bigint, status member_status, joined_at date)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not authorized'; end if;
  return query select p.full_name, m.member_number, m.status, m.joined_at
    from members m join profiles p on p.id = m.user_id where m.card_token = token;
end $$;

-- RLS em todas as tabelas
alter table profiles enable row level security;
alter table admin_roles enable row level security;
alter table membership_plans enable row level security;
alter table members enable row level security;
alter table monthly_invoices enable row level security;
alter table payments enable row level security;
alter table payment_webhook_events enable row level security;
alter table news enable row level security;
alter table matches enable row level security;
alter table announcements enable row level security;
alter table audit_logs enable row level security;

-- profiles
create policy profiles_select on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_update_own on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_update on profiles for update using (has_role(array['superadmin','admin']::admin_role[]));
-- members (socio nao altera o proprio status)
create policy members_select on members for select using (user_id = auth.uid() or is_admin());
create policy members_admin_update on members for update using (has_role(array['superadmin','admin']::admin_role[]));
-- financeiro: sócio ve o proprio; financeiro/admins veem todos. Escrita apenas via service role (servidor)
create policy invoices_select on monthly_invoices for select
  using (member_id in (select id from members where user_id = auth.uid()) or is_admin());
create policy payments_select on payments for select
  using (member_id in (select id from members where user_id = auth.uid()) or is_admin());
create policy webhook_events_select on payment_webhook_events for select
  using (has_role(array['superadmin','financeiro']::admin_role[]));
create policy plans_select on membership_plans for select using (true);
create policy plans_write on membership_plans for all using (has_role(array['superadmin']::admin_role[]))
  with check (has_role(array['superadmin']::admin_role[]));
-- conteudo do clube
create policy news_select on news for select using (published or is_admin());
create policy news_write on news for all using (has_role(array['superadmin','admin']::admin_role[]))
  with check (has_role(array['superadmin','admin']::admin_role[]));
create policy matches_select on matches for select using (true);
create policy matches_write on matches for all using (has_role(array['superadmin','admin']::admin_role[]))
  with check (has_role(array['superadmin','admin']::admin_role[]));
create policy announcements_select on announcements for select using (published or is_admin());
create policy announcements_write on announcements for all using (has_role(array['superadmin','admin']::admin_role[]))
  with check (has_role(array['superadmin','admin']::admin_role[]));
-- administracao
create policy admin_roles_select on admin_roles for select using (user_id = auth.uid() or has_role(array['superadmin']::admin_role[]));
create policy admin_roles_write on admin_roles for all using (has_role(array['superadmin']::admin_role[]))
  with check (has_role(array['superadmin']::admin_role[]));
create policy audit_select on audit_logs for select using (has_role(array['superadmin','admin']::admin_role[]));
create policy audit_insert on audit_logs for insert with check (is_admin() and actor_id = auth.uid());
