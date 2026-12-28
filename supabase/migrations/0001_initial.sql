-- ============================================================================
-- Mana Godavari Farm — initial schema
-- Run in Supabase SQL Editor or via `supabase db push`.
--
-- Security model:
--   * RLS is enabled on every table and no policies are granted to anon /
--     authenticated. All reads and writes go through Next.js server code.
--   * Customers use /api/orders (server-side validation + server-side pricing).
--   * Admin pages check Supabase Auth + public.admin_users, then use the
--     server-only secret key. The secret key never reaches the browser.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.order_status as enum (
    'pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum (
    'pending', 'awaiting_verification', 'paid', 'failed', 'refunded'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.support_status as enum ('open', 'in_progress', 'resolved');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  pack_size integer not null check (pack_size >= 1 and pack_size <= 1000),
  price_paise integer not null check (price_paise >= 0),
  image_url text not null default '/images/product-6.jpg',
  badge text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  subtotal_paise integer not null check (subtotal_paise >= 0),
  delivery_fee_paise integer not null default 0 check (delivery_fee_paise >= 0),
  total_paise integer not null check (total_paise >= 0),
  -- Order fulfilment status and payment status are intentionally independent.
  order_status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'pending',
  payment_method text not null default 'upi',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  -- Snapshot fields preserve what the customer actually ordered.
  product_name text not null,
  pack_size integer not null check (pack_size >= 1),
  unit_price_paise integer not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity >= 1 and quantity <= 20),
  line_total_paise integer not null check (line_total_paise >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  amount_paise integer not null check (amount_paise >= 0),
  method text not null default 'upi',
  status public.payment_status not null default 'pending',
  upi_id text not null default '',
  -- UPI UTR / reference submitted by the customer. Collected for manual review.
  transaction_ref text,
  verified_at timestamptz,
  verified_by text,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_queries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  subject text not null,
  message text not null,
  status public.support_status not null default 'open',
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Supabase Auth users listed here are allowed into /admin.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists products_active_sort_idx on public.products (is_active, sort_order);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_order_status_idx on public.orders (order_status);
create index if not exists orders_payment_status_idx on public.orders (payment_status);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists payments_status_idx on public.payments (status);
create index if not exists payments_created_at_idx on public.payments (created_at desc);
create index if not exists support_queries_status_idx on public.support_queries (status);
create index if not exists support_queries_created_at_idx on public.support_queries (created_at desc);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists payments_set_updated_at on public.payments;
create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

drop trigger if exists support_queries_set_updated_at on public.support_queries;
create trigger support_queries_set_updated_at
  before update on public.support_queries
  for each row execute function public.set_updated_at();

drop trigger if exists settings_set_updated_at on public.settings;
create trigger settings_set_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

-- Keeps orders.payment_status in sync when payments.status changes. The
-- payments row is the source of truth; order_status is never touched here.
create or replace function public.sync_order_payment_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.orders
     set payment_status = new.status,
         updated_at = now()
   where id = new.order_id;
  return new;
end;
$$;

drop trigger if exists payments_sync_order_status on public.payments;
create trigger payments_sync_order_status
  after insert or update of status on public.payments
  for each row execute function public.sync_order_payment_status();

-- ---------------------------------------------------------------------------
-- Row Level Security (deny-by-default for anon/authenticated)
-- ---------------------------------------------------------------------------
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.support_queries enable row level security;
alter table public.settings enable row level security;
alter table public.admin_users enable row level security;

revoke all on table public.products from anon, authenticated;
revoke all on table public.orders from anon, authenticated;
revoke all on table public.order_items from anon, authenticated;
revoke all on table public.payments from anon, authenticated;
revoke all on table public.support_queries from anon, authenticated;
revoke all on table public.settings from anon, authenticated;
revoke all on table public.admin_users from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Seed data (safe to re-run)
-- ---------------------------------------------------------------------------
insert into public.products
  (id, slug, name, description, pack_size, price_paise, image_url, badge, is_active, sort_order)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'regular-eggs-6',
    'Regular Eggs',
    'Six farm-fresh country eggs, collected every morning — just right for a small family breakfast.',
    6, 6000, '/images/product-6.jpg', 'Everyday essential', true, 1
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'regular-eggs-12',
    'Regular Eggs',
    'A dozen wholesome, protein-rich country eggs from our farm — our most-loved family pack.',
    12, 11000, '/images/product-12.jpg', 'Most popular', true, 2
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'farm-pack-30',
    'Farm Pack',
    'Thirty fresh eggs in a sturdy farm pack — great for big families, weekend baking and sharing.',
    30, 26000, '/images/product-30.jpg', 'Best value', true, 3
  )
on conflict (slug) do nothing;

insert into public.settings (key, value)
values (
  'store',
  '{
    "brandName": "Mana Godavari Farm",
    "tagline": "Fresh & Healthy Country Eggs",
    "phone": "+91 89855 54242",
    "email": "managodavarifarm@gmail.com",
    "instagram": "https://www.instagram.com/managodavarifarm/",
    "address": "Godavari Delta, Rajahmundry, East Godavari, Andhra Pradesh 533101",
    "deliveryAreas": "Rajahmundry, Kakinada and selected areas in Hyderabad",
    "deliveryZones": [
      { "id": "hub-1", "name": "Rajahmundry", "latitude": 17.0005, "longitude": 81.804, "radiusKm": 10, "isActive": true },
      { "id": "hub-2", "name": "Kakinada", "latitude": 16.9891, "longitude": 82.2475, "radiusKm": 10, "isActive": true },
      { "id": "hub-3", "name": "Hyderabad (KPHB)", "latitude": 17.4479, "longitude": 78.3898, "radiusKm": 10, "isActive": true }
    ],
    "deliveryEstimate": "We collect all orders first, then source fresh stock and deliver as it arrives.",
    "acceptingOrders": true,
    "deliveryFeePaise": 0,
    "upiId": "managodavarifarm@upi",
    "upiPayeeName": "Mana Godavari Farm",
    "announcement": "Free local delivery in Rajahmundry & Kakinada"
  }'::jsonb
)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- After creating your admin user (Authentication → Users), grant access with:
--
--   insert into public.admin_users (user_id, email)
--   select id, email from auth.users where email = 'owner@example.com'
--   on conflict (user_id) do nothing;
--
-- Or run: npm run create-admin -- owner@example.com 'strong-password'
-- ---------------------------------------------------------------------------
