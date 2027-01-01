-- ============================================================================
-- BessBi : correctif de sécurité complet (prix, livraison, codes promo, avis)
-- À exécuter dans Supabase -> SQL Editor (après schema.sql). Relançable.
-- Remarque : préserve vos stocks exacts existants (ne remet pas stock à 10).
-- ============================================================================
begin;

-- 1. Nettoyage d'éventuels anciens triggers pour éviter les doublons
drop trigger if exists trg_reset_order_amounts on public.orders;
drop trigger if exists trg_enforce_item_price on public.order_items;
drop trigger if exists trg_recompute_order_total on public.order_items;
drop trigger if exists trg_force_catalog_price on public.order_items;
drop trigger if exists trg_refresh_order_totals on public.order_items;
drop trigger if exists trg_verify_review_purchase on public.product_reviews;
drop trigger if exists trg_block_review_move on public.product_reviews;

-- 2. Frais de livraison côté serveur (identiques à REGIONS dans script.js)
create table if not exists public.delivery_fees (
  region text primary key,
  relais_ugb integer not null,
  relais integer not null,
  domicile integer not null
);
alter table public.delivery_fees enable row level security;

insert into public.delivery_fees (region, relais_ugb, relais, domicile) values
  ('Saint-Louis', 100, 200, 600),
  ('Louga', 1500, 1500, 2000),
  ('Thiès', 1500, 1500, 2500),
  ('Dakar', 1500, 1500, 2500),
  ('Diourbel', 2000, 2000, 2500),
  ('Fatick', 2000, 2000, 3000),
  ('Kaolack', 2000, 2000, 3000),
  ('Kaffrine', 2500, 2500, 3500),
  ('Matam', 2500, 2500, 3500),
  ('Tambacounda', 3000, 3000, 4000),
  ('Kolda', 3000, 3000, 4000),
  ('Sédhiou', 3000, 3000, 4000),
  ('Ziguinchor', 3000, 3000, 4000),
  ('Kédougou', 3500, 3500, 4500)
on conflict (region) do update set
  relais_ugb = excluded.relais_ugb,
  relais = excluded.relais,
  domicile = excluded.domicile;

-- 3. Une nouvelle commande démarre à 0 : les montants et la réf du navigateur sont ignorés
create or replace function public.reset_order_amounts()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.tracking_ref := public.generate_tracking_ref();
  new.subtotal := 0;
  new.discount := 0;
  new.delivery_fee := 0;
  new.total := 0;
  return new;
end;
$$;

create trigger trg_reset_order_amounts
  before insert on public.orders
  for each row execute function public.reset_order_amounts();

-- 4. Le prix et le nom de chaque article viennent du catalogue (quantité max : 10)
create or replace function public.force_catalog_price()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  prod public.products%rowtype;
begin
  if not exists (
    select 1 from public.orders
    where id = new.order_id and status = 'enregistree'
  ) then
    raise exception 'Commande déjà traitée.';
  end if;

  select * into prod
  from public.products
  where id = new.product_id and is_published;

  if not found then
    raise exception 'Article introuvable ou non publié.';
  end if;

  if new.quantity > 10 then
    raise exception 'Quantité maximale : 10 par article.';
  end if;

  new.unit_price := prod.price;
  new.product_name := prod.name;
  return new;
end;
$$;

create trigger trg_force_catalog_price
  before insert on public.order_items
  for each row execute function public.force_catalog_price();

-- 5. Sous-total, remise promo, livraison et total recalculés par le serveur
create or replace function public.refresh_order_totals()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
  s integer;
  d integer := 0;
  f integer := 0;
  code text;
begin
  select * into o from public.orders where id = new.order_id;
  select coalesce(sum(line_total), 0) into s
  from public.order_items where order_id = new.order_id;

  code := upper(coalesce(o.promo_code, ''));
  if code = 'BESSBI10' and s >= 10000 then
    d := round(s * 0.10);
  elsif code = 'BESSBI5' then
    d := round(s * 0.05);
  elsif code = 'CAMPUS500' and s >= 5000 then
    d := 500;
  end if;

  select case o.delivery_mode
           when 'relais_ugb' then relais_ugb
           when 'relais' then relais
           when 'domicile' then domicile
           else 0
         end
    into f
  from public.delivery_fees
  where region = o.region;

  f := coalesce(f, 0);
  if o.region = 'Saint-Louis' and s - d >= 25000 then
    f := 0;
  end if;

  update public.orders
     set subtotal = s,
         discount = d,
         delivery_fee = f,
         total = s - d + f
   where id = new.order_id;

  return null;
end;
$$;

create trigger trg_refresh_order_totals
  after insert on public.order_items
  for each row execute function public.refresh_order_totals();

-- 6. Plus d'ajout d'articles après confirmation de la commande (RLS)
drop policy if exists "order_items_insert_own" on public.order_items;
create policy "order_items_insert_own" on public.order_items
  for insert with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.user_id = auth.uid()
        and o.status = 'enregistree'
    )
  );

-- 7. Avis vérifié : seulement après livraison (INSERT et UPDATE)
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
    and o.status = 'livree'
  order by o.created_at desc
  limit 1;

  if matched_order is null then
    raise exception 'Avis possible seulement après la livraison de cet article.';
  end if;

  new.order_id := matched_order;
  new.verified_purchase := true;
  return new;
end;
$$;

create trigger trg_verify_review_purchase
  before insert or update on public.product_reviews
  for each row execute function public.check_verified_purchase();

-- 8. Empêcher de déplacer un avis vers un autre article ou client
create or replace function public.block_review_move()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.product_id <> old.product_id or new.user_id <> old.user_id then
    raise exception 'Impossible de déplacer un avis.';
  end if;
  return new;
end;
$$;

create trigger trg_block_review_move
  before update on public.product_reviews
  for each row execute function public.block_review_move();

-- 9. La vue des notes respecte maintenant les règles RLS
alter view public.product_rating_stats set (security_invoker = true);

commit;
