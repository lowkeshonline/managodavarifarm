-- ============================================================================
-- Mana Godavari Farm — service_role table grants
-- Run after 0003_order_hub_and_estimated_delivery.sql.
--
-- The server uses the secret / service_role key for all database access.
-- RLS and privileges remain deny-all for anon / authenticated; only
-- service_role gets DML access to the application tables here.
-- ============================================================================

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
