-- Loja: catálogo com preço de sócio protegido (já aplicada no projeto Socio)
create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null, description text, sizes text, image_url text,
  price_cents integer not null check (price_cents > 0),
  member_price_cents integer check (member_price_cents is null or (member_price_cents > 0 and member_price_cents <= price_cents)),
  active boolean not null default true, position integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger trg_products_updated before update on products for each row execute function set_updated_at();
alter table products enable row level security;
create policy products_admin_select on products for select using (is_admin());
create policy products_write on products for all using (has_role(array['superadmin','admin']::admin_role[]))
  with check (has_role(array['superadmin','admin']::admin_role[]));

create or replace function shop_products()
returns table (id uuid, name text, description text, sizes text, image_url text, price_cents integer, member_price_cents integer, is_member boolean, member_number bigint)
language sql stable security definer set search_path = public as $$
  with me as (select m.member_number from members m where m.user_id = auth.uid() and m.status = 'active' limit 1)
  select p.id, p.name, p.description, p.sizes, p.image_url, p.price_cents,
         case when exists (select 1 from me) then p.member_price_cents end,
         exists (select 1 from me), (select member_number from me)
  from products p where p.active order by p.position, p.created_at desc;
$$;
revoke all on function shop_products() from public;
grant execute on function shop_products() to anon, authenticated;
