-- ============================================================================
-- BessBi — Schéma de base de données PostgreSQL / Supabase (Production)
-- Comptes clients, Catalogue, Commandes, Suivi de colis, Avis vérifiés & KPIs
-- ============================================================================

-- 1. Extensions utiles
create extension if not exists "pgcrypto";

-- 2. Types personnalisés (ENUM)
do $$ begin
  create type public.user_role as enum ('client', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum (
    'enregistree',
    'confirmee',
    'en_livraison',
    'livree',
    'annulee'
  );
exception when duplicate_object then null; end $$;

-- 3. Table des profils clients (liée à Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  phone text not null,
  email text,
  region text default 'Saint-Louis',
  address text default '',
  role public.user_role not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Table du catalogue produits (sans prix d'achat cost_price côté public)
create table if not exists public.products (
  id bigint primary key,
  name text not null,
  category text not null,
  price integer not null check (price >= 0),
  old_price integer check (old_price is null or old_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  description text default '',
  base_rating numeric(2,1) not null default 4.5 check (base_rating between 0 and 5),
  base_review_count integer not null default 0 check (base_review_count >= 0),
  is_published boolean not null default true,
  is_confirmed boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Générateur de référence de suivi unique (BB-XXXX)
create sequence if not exists public.order_ref_seq start 1001;

create or replace function public.generate_tracking_ref()
returns text
language plpgsql
as $$
declare
  seq_num bigint;
begin
  seq_num := nextval('public.order_ref_seq');
  return 'BB-' || lpad(seq_num::text, 4, '0');
end;
$$;

-- 6. Table des commandes
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  tracking_ref text not null unique default public.generate_tracking_ref(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  customer_name text not null,
  customer_phone text not null,
  region text not null,
  address text default '',
  delivery_mode text default 'standard',
  payment_method text default 'Wave',
  promo_code text,
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  total integer not null check (total >= 0),
  status public.order_status not null default 'enregistree',
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Table des lignes de commande (articles achetés)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id bigint references public.products(id) on delete set null,
  product_name text not null,
  product_image_url text,
  size text,
  color text,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  line_total integer generated always as (quantity * unit_price) stored
);

-- 8. Historique des statuts de colis (pour la timeline de suivi)
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  note text default '',
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 9. Table des avis clients vérifiés (1 avis max par client et par produit)
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id bigint not null references public.products(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(trim(comment)) >= 3 and char_length(comment) <= 1000),
  verified_purchase boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

-- 10. Journal privé des notifications (nouveaux inscrits / commandes pour alerte SMS)
create table if not exists public.notifications_log (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('new_client', 'new_order', 'status_change')),
  reference_id text,
  payload jsonb not null default '{}'::jsonb,
  sent boolean not null default false,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- 11. Index pour de bonnes performances
create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_tracking_ref on public.orders(tracking_ref);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_order_items_product_id on public.order_items(product_id);
create index if not exists idx_reviews_product_id on public.product_reviews(product_id);
create index if not exists idx_status_history_order_id on public.order_status_history(order_id);

-- 12. Fonction utilitaire updated_at
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated
  before update on public.products
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated
  before update on public.orders
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_reviews_updated on public.product_reviews;
create trigger trg_reviews_updated
  before update on public.product_reviews
  for each row execute function public.touch_updated_at();

-- 13. Création automatique du profil + journal d'alerte à chaque inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  total_clients bigint;
begin
  insert into public.profiles (id, full_name, phone, email, region)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Client BessBi'),
    coalesce(trim(new.raw_user_meta_data->>'phone'), ''),
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data->>'region'), ''), 'Saint-Louis')
  )
  on conflict (id) do nothing;

  select count(*) into total_clients from public.profiles where role = 'client';

  insert into public.notifications_log (event_type, reference_id, payload)
  values (
    'new_client',
    new.id::text,
    jsonb_build_object(
      'full_name', coalesce(new.raw_user_meta_data->>'full_name', 'Client BessBi'),
      'phone', coalesce(new.raw_user_meta_data->>'phone', ''),
      'total_clients', total_clients
    )
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 14. Historisation automatique des statuts de commande
create or replace function public.log_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') or (old.status is distinct from new.status) then
    insert into public.order_status_history (order_id, status, changed_by)
    values (new.id, new.status, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists trg_order_status_history on public.orders;
create trigger trg_order_status_history
  after insert or update of status on public.orders
  for each row execute function public.log_order_status_change();

-- 15. Vérification automatique d'achat réel avant d'accepter un avis
create or replace function public.check_verified_purchase()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  matched_order uuid;
begin
  select o.id into matched_order
  from public.orders o
  join public.order_items oi on oi.order_id = o.id
  where o.user_id = new.user_id
    and oi.product_id = new.product_id
    and o.status <> 'annulee'
  order by o.created_at desc
  limit 1;

  if matched_order is null then
    raise exception 'Seuls les clients ayant commandé cet article peuvent laisser un avis.';
  end if;

  new.order_id := matched_order;
  new.verified_purchase := true;
  return new;
end;
$$;

drop trigger if exists trg_verify_review_purchase on public.product_reviews;
create trigger trg_verify_review_purchase
  before insert on public.product_reviews
  for each row execute function public.check_verified_purchase();

-- 16. Vue publique : statistiques et pourcentages d'étoiles (5★ à 1★) par produit
create or replace view public.product_rating_stats as
select
  p.id as product_id,
  count(r.id)::integer as total_reviews,
  coalesce(round(avg(r.rating)::numeric, 2), p.base_rating) as average_rating,
  coalesce(round(100.0 * count(*) filter (where r.rating = 5) / nullif(count(r.id), 0), 1), 0) as pct_5,
  coalesce(round(100.0 * count(*) filter (where r.rating = 4) / nullif(count(r.id), 0), 1), 0) as pct_4,
  coalesce(round(100.0 * count(*) filter (where r.rating = 3) / nullif(count(r.id), 0), 1), 0) as pct_3,
  coalesce(round(100.0 * count(*) filter (where r.rating = 2) / nullif(count(r.id), 0), 1), 0) as pct_2,
  coalesce(round(100.0 * count(*) filter (where r.rating = 1) / nullif(count(r.id), 0), 1), 0) as pct_1
from public.products p
left join public.product_reviews r on r.product_id = p.id
group by p.id, p.base_rating;

-- 17. Fonction admin pour vérifier le rôle
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 18. Fonction admin : compteur de clients inscrits & KPIs boutique
create or replace function public.get_dashboard_kpis()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Accès réservé à l''administrateur BessBi.';
  end if;

  select jsonb_build_object(
    'total_clients', (select count(*) from public.profiles where role = 'client'),
    'total_orders', (select count(*) from public.orders),
    'pending_orders', (select count(*) from public.orders where status in ('enregistree', 'confirmee', 'en_livraison')),
    'delivered_orders', (select count(*) from public.orders where status = 'livree'),
    'total_revenue_fcfa', coalesce((select sum(total) from public.orders where status <> 'annulee'), 0),
    'total_reviews', (select count(*) from public.product_reviews)
  ) into result;

  return result;
end;
$$;

-- ============================================================================
-- 19. SÉCURITÉ : Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.product_reviews enable row level security;
alter table public.notifications_log enable row level security;

-- PROFILES : chacun voit/modifie son profil, l'admin voit tout
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = 'client');

-- PRODUCTS : tout le monde voit les articles publiés, seul l'admin modifie
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
  for select using (is_published = true or public.is_admin());

drop policy if exists "products_admin_all" on public.products;
create policy "products_admin_all" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- ORDERS : client voit/crée ses propres commandes, seul l'admin modifie les statuts
drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders_insert_own" on public.orders;
create policy "orders_insert_own" on public.orders
  for insert with check (user_id = auth.uid() and status = 'enregistree');

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- ORDER_ITEMS : liés à la commande du client ou admin
drop policy if exists "order_items_select_own_or_admin" on public.order_items;
create policy "order_items_select_own_or_admin" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "order_items_insert_own" on public.order_items;
create policy "order_items_insert_own" on public.order_items
  for insert with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- ORDER_STATUS_HISTORY : visible par le client propriétaire ou l'admin
drop policy if exists "status_history_select_own_or_admin" on public.order_status_history;
create policy "status_history_select_own_or_admin" on public.order_status_history
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

-- PRODUCT_REVIEWS : lisibles par tous, ajoutés uniquement par client connecté ayant acheté
drop policy if exists "reviews_public_read" on public.product_reviews;
create policy "reviews_public_read" on public.product_reviews
  for select using (true);

drop policy if exists "reviews_insert_own" on public.product_reviews;
create policy "reviews_insert_own" on public.product_reviews
  for insert with check (user_id = auth.uid());

drop policy if exists "reviews_update_own" on public.product_reviews;
create policy "reviews_update_own" on public.product_reviews
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and verified_purchase = true);

drop policy if exists "reviews_delete_own_or_admin" on public.product_reviews;
create policy "reviews_delete_own_or_admin" on public.product_reviews
  for delete using (user_id = auth.uid() or public.is_admin());

-- NOTIFICATIONS_LOG : réservé strictement à l'admin
drop policy if exists "notifications_admin_only" on public.notifications_log;
create policy "notifications_admin_only" on public.notifications_log
  for all using (public.is_admin()) with check (public.is_admin());
