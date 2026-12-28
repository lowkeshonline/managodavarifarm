-- ============================================================================
-- Mana Godavari Farm — delivery check cache, Google Routes budget & RLS
-- Run after 0001_initial.sql.
--
-- Security model:
--   * Both tables are server-only: RLS is enabled, no policies are granted to
--     anon / authenticated, and all table privileges are revoked from them.
--     The server-only service role bypasses RLS.
--   * The monthly Google Routes counter is incremented atomically by a
--     security-definer function so concurrent serverless instances cannot
--     exceed the configured monthly request budget.
-- ============================================================================

create table if not exists public.delivery_checks (
  cache_key text primary key,
  latitude double precision not null check (latitude between 6 and 38),
  longitude double precision not null check (longitude between 68 and 98),
  zones_hash text not null,
  result jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists delivery_checks_expires_at_idx
  on public.delivery_checks (expires_at);

create table if not exists public.delivery_routes_usage (
  month_key text primary key check (month_key ~ '^[0-9]{4}-[0-9]{2}$'),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);

alter table public.delivery_checks enable row level security;
alter table public.delivery_routes_usage enable row level security;

revoke all on table public.delivery_checks from public, anon, authenticated;
revoke all on table public.delivery_routes_usage from public, anon, authenticated;
grant select, insert, update, delete on table public.delivery_checks to service_role;
grant select, insert, update, delete on table public.delivery_routes_usage to service_role;

-- Atomically reserve one Google Routes request for the UTC month. Returns
-- false once request_count has reached p_limit (max 70,000) so the external
-- API quota is never exceeded.
create or replace function public.consume_delivery_routes_budget(
  p_month text,
  p_limit integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_month is null
     or p_month !~ '^[0-9]{4}-[0-9]{2}$'
     or p_limit is null
     or p_limit < 1
     or p_limit > 70000 then
    raise exception 'Invalid delivery routes budget request';
  end if;

  insert into public.delivery_routes_usage (month_key, request_count, updated_at)
  values (p_month, 1, now())
  on conflict (month_key) do update
    set request_count = public.delivery_routes_usage.request_count + 1,
        updated_at = now()
    where public.delivery_routes_usage.request_count < p_limit
  returning request_count into v_count;

  return v_count is not null;
end;
$$;

revoke all on function public.consume_delivery_routes_budget(text, integer)
  from public, anon, authenticated;
grant execute on function public.consume_delivery_routes_budget(text, integer)
  to service_role;
