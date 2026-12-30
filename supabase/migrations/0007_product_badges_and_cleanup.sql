-- ============================================================================
-- Product labels (multiple badges) + catalog cleanup
-- ============================================================================

alter table public.products
  add column if not exists badges text[] not null default '{}';

-- Carry the old single badge over to the new list column.
update public.products
   set badges = array[badge]
 where badge is not null
   and btrim(badge) <> ''
   and coalesce(cardinality(badges), 0) = 0;

-- Retire the discontinued 30-egg country pack from the storefront.
delete from public.products
 where slug = 'natu-kodi-eggs-30-pcs';
