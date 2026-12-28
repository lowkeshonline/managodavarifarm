-- ============================================================================
-- Mana Godavari Farm — selected delivery hub & estimated delivery date
-- Run after 0002_delivery_checks.sql.
--
-- Columns are nullable so existing orders keep working. Orders remain
-- server-only: RLS is already enabled and anon/authenticated privileges are
-- revoked in 0001_initial.sql; the service role performs all writes.
-- ============================================================================

alter table public.orders
  add column if not exists hub_id text,
  add column if not exists hub_name text,
  add column if not exists estimated_delivery_date date;

comment on column public.orders.hub_id is 'Delivery hub selected by the customer at checkout.';
comment on column public.orders.hub_name is 'Snapshot of the selected delivery hub name at checkout.';
comment on column public.orders.estimated_delivery_date is 'Admin-assigned estimated delivery date (IST calendar date) for paid orders.';
