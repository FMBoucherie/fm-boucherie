-- =====================================================================
--  F.M. BOUCHERIE — Schéma de base de données Supabase
--  À exécuter UNE fois dans : Supabase > SQL Editor > New query > Run
-- =====================================================================

-- ---------- PROFILS CLIENTS (liés aux comptes Supabase Auth) ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Fonction utilitaire : l'utilisateur connecté est-il gérant ?
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
          new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Un client ne peut pas se donner lui-même le rôle gérant
create or replace function public.protect_admin_flag()
returns trigger language plpgsql set search_path = public as $$
begin
  -- Depuis le site (rôles anon/authenticated), seul un gérant peut changer ce champ.
  -- Depuis le SQL Editor de Supabase (rôle postgres), c'est autorisé.
  if current_user in ('anon','authenticated') and not public.is_admin() then
    new.is_admin := old.is_admin;
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect_admin on public.profiles;
create trigger profiles_protect_admin
  before update on public.profiles for each row execute function public.protect_admin_flag();

-- ---------- ADRESSES DE LIVRAISON ENREGISTRÉES ----------
create table if not exists public.addresses (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  label       text not null default 'Domicile',
  line1       text not null,
  postcode    text not null,
  city        text not null,
  created_at  timestamptz not null default now()
);

-- ---------- CATALOGUE ----------
create table if not exists public.products (
  id           bigint generated always as identity primary key,
  slug         text unique not null,
  name         text not null,
  description  text,
  category     text not null default 'porc' check (category in ('porc','volaille','autre')),
  unit         text not null check (unit in ('kg','piece')),
  price        numeric(8,2) not null check (price >= 0),
  promo_price  numeric(8,2) check (promo_price is null or promo_price >= 0),
  stock        numeric(10,2),             -- NULL = stock illimité
  image_url    text,
  active       boolean not null default true,
  position     int not null default 100,
  created_at   timestamptz not null default now()
);

-- ---------- ZONES DE LIVRAISON (Marseille et environs) ----------
create table if not exists public.delivery_zones (
  postcode   text not null,
  city       text not null,
  fee        numeric(8,2) not null default 0,
  min_order  numeric(8,2) not null default 0,
  active     boolean not null default true,
  primary key (postcode, city)
);

-- ---------- COMMANDES ----------
create table if not exists public.orders (
  id              bigint generated always as identity (start with 1001) primary key,
  user_id         uuid references auth.users(id) on delete set null,
  customer_name   text not null,
  phone           text not null,
  email           text,
  address_line    text not null,
  postcode        text not null,
  city            text not null,
  delivery_date   date not null,
  delivery_slot   text not null,
  notes           text,
  payment_method  text not null default 'especes' check (payment_method in ('especes','cb_livraison','virement')),
  subtotal        numeric(10,2) not null,
  delivery_fee    numeric(10,2) not null,
  total           numeric(10,2) not null,
  status          text not null default 'nouvelle'
                  check (status in ('nouvelle','en_preparation','en_livraison','livree','annulee')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.order_items (
  id            bigint generated always as identity primary key,
  order_id      bigint not null references public.orders(id) on delete cascade,
  product_id    bigint references public.products(id) on delete set null,
  product_name  text not null,
  unit          text not null,
  unit_price    numeric(8,2) not null,
  quantity      numeric(8,2) not null,
  line_total    numeric(10,2) not null
);

create index if not exists orders_user_idx   on public.orders(user_id);
create index if not exists orders_status_idx on public.orders(status, created_at desc);
create index if not exists items_order_idx   on public.order_items(order_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- =====================================================================
--  SÉCURITÉ (Row Level Security)
-- =====================================================================
alter table public.profiles       enable row level security;
alter table public.addresses      enable row level security;
alter table public.products       enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;

-- Profils
drop policy if exists "profil: lecture"  on public.profiles;
drop policy if exists "profil: maj"      on public.profiles;
create policy "profil: lecture" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profil: maj"     on public.profiles for update using (id = auth.uid() or public.is_admin());

-- Adresses : chacun gère les siennes
drop policy if exists "adresses: propriétaire" on public.addresses;
create policy "adresses: propriétaire" on public.addresses for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Produits : tout le monde voit les produits actifs, le gérant gère tout
drop policy if exists "produits: lecture" on public.products;
drop policy if exists "produits: gérant"  on public.products;
create policy "produits: lecture" on public.products for select using (active or public.is_admin());
create policy "produits: gérant"  on public.products for all using (public.is_admin()) with check (public.is_admin());

-- Zones
drop policy if exists "zones: lecture" on public.delivery_zones;
drop policy if exists "zones: gérant"  on public.delivery_zones;
create policy "zones: lecture" on public.delivery_zones for select using (active or public.is_admin());
create policy "zones: gérant"  on public.delivery_zones for all using (public.is_admin()) with check (public.is_admin());

-- Commandes : le client voit les siennes, le gérant voit et modifie tout.
-- La création passe UNIQUEMENT par la fonction place_order() ci-dessous.
drop policy if exists "commandes: lecture" on public.orders;
drop policy if exists "commandes: gérant"  on public.orders;
create policy "commandes: lecture" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "commandes: gérant"  on public.orders for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "lignes: lecture" on public.order_items;
create policy "lignes: lecture" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);

-- =====================================================================
--  PRISE DE COMMANDE SÉCURISÉE
--  Les prix, frais et totaux sont recalculés côté serveur :
--  le navigateur ne peut pas tricher sur les montants.
-- =====================================================================
create or replace function public.place_order(p_customer jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_zone      public.delivery_zones;
  v_date      date := (p_customer->>'delivery_date')::date;
  v_slot      text := p_customer->>'delivery_slot';
  v_today     date := (now() at time zone 'Europe/Paris')::date;
  v_item      jsonb;
  v_prod      public.products;
  v_qty       numeric;
  v_price     numeric;
  v_subtotal  numeric := 0;
  v_order_id  bigint;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Votre panier est vide.';
  end if;
  if coalesce(trim(p_customer->>'customer_name'),'') = '' or coalesce(trim(p_customer->>'phone'),'') = ''
     or coalesce(trim(p_customer->>'address_line'),'') = '' then
    raise exception 'Nom, téléphone et adresse sont obligatoires.';
  end if;

  -- Zone de livraison
  select * into v_zone from public.delivery_zones
   where postcode = trim(p_customer->>'postcode') and city = p_customer->>'city' and active;
  if not found then
    raise exception 'Désolé, nous ne livrons pas encore à cette adresse (Marseille et environs uniquement).';
  end if;

  -- Créneau : du lendemain à J+14, du lundi au samedi
  if v_date is null or v_date <= v_today or v_date > v_today + 14 then
    raise exception 'Date de livraison invalide (à partir de demain, sous 14 jours).';
  end if;
  if extract(isodow from v_date) = 7 then
    raise exception 'Pas de livraison le dimanche.';
  end if;
  if v_slot not in ('10h-12h','14h-16h','17h-19h') then
    raise exception 'Créneau de livraison invalide.';
  end if;

  insert into public.orders (user_id, customer_name, phone, email, address_line, postcode, city,
                             delivery_date, delivery_slot, notes, payment_method,
                             subtotal, delivery_fee, total)
  values (auth.uid(), trim(p_customer->>'customer_name'), trim(p_customer->>'phone'),
          nullif(trim(p_customer->>'email'),''), trim(p_customer->>'address_line'),
          v_zone.postcode, v_zone.city, v_date, v_slot, nullif(trim(p_customer->>'notes'),''),
          coalesce(nullif(p_customer->>'payment_method',''),'especes'), 0, 0, 0)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_prod from public.products where id = (v_item->>'product_id')::bigint and active for update;
    if not found then raise exception 'Un produit du panier n''est plus disponible.'; end if;

    v_qty := (v_item->>'quantity')::numeric;
    if v_prod.unit = 'kg' then
      if v_qty < 0.5 or v_qty > 50 or (v_qty * 2) <> trunc(v_qty * 2) then
        raise exception 'Quantité invalide pour % (par 0,5 kg).', v_prod.name;
      end if;
    else
      if v_qty < 1 or v_qty > 200 or v_qty <> trunc(v_qty) then
        raise exception 'Quantité invalide pour %.', v_prod.name;
      end if;
    end if;

    if v_prod.stock is not null then
      if v_prod.stock < v_qty then
        raise exception 'Stock insuffisant pour % (reste %).', v_prod.name, v_prod.stock;
      end if;
      update public.products set stock = stock - v_qty where id = v_prod.id;
    end if;

    v_price := coalesce(v_prod.promo_price, v_prod.price);
    insert into public.order_items (order_id, product_id, product_name, unit, unit_price, quantity, line_total)
    values (v_order_id, v_prod.id, v_prod.name, v_prod.unit, v_price, v_qty, round(v_price * v_qty, 2));
    v_subtotal := v_subtotal + round(v_price * v_qty, 2);
  end loop;

  if v_subtotal < v_zone.min_order then
    raise exception 'Minimum de commande pour % : % €.', v_zone.city, v_zone.min_order;
  end if;

  update public.orders
     set subtotal = v_subtotal, delivery_fee = v_zone.fee, total = v_subtotal + v_zone.fee
   where id = v_order_id;

  return jsonb_build_object('id', v_order_id, 'total', v_subtotal + v_zone.fee);
end $$;

revoke all on function public.place_order(jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated;

-- Temps réel : le back-office reçoit les nouvelles commandes instantanément
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when others then null; end $$;
