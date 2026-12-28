-- Checkout drafts are private and become orders atomically on reference submission.
create table if not exists public.order_drafts (
  id uuid primary key,
  order_number text not null unique,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.order_drafts enable row level security;
revoke all on public.order_drafts from anon, authenticated;
grant select, insert, update, delete on public.order_drafts to service_role;

create or replace function public.submit_order_draft(draft_id uuid, reference text)
returns void language plpgsql security invoker set search_path = public as $$
declare
  draft public.order_drafts%rowtype;
  o jsonb;
  p jsonb;
  item jsonb;
begin
  select * into draft from public.order_drafts where id = draft_id for update;
  if not found then return; end if;
  o := draft.payload->'order';
  p := draft.payload->'payment';
  insert into public.orders (id, order_number, customer_name, customer_phone, delivery_address,
    latitude, longitude, subtotal_paise, delivery_fee_paise, total_paise, order_status,
    payment_status, payment_method, notes, hub_id, hub_name, estimated_delivery_date, created_at, updated_at)
  values (draft.id, draft.order_number, o->>'customerName', o->>'customerPhone', o->>'deliveryAddress',
    (o->>'latitude')::double precision, (o->>'longitude')::double precision,
    (o->>'subtotalPaise')::integer, (o->>'deliveryFeePaise')::integer, (o->>'totalPaise')::integer,
    'pending', 'awaiting_verification', o->>'paymentMethod', o->>'notes', o->>'hubId', o->>'hubName',
    nullif(o->>'estimatedDeliveryDate', '')::date, now(), now());
  for item in select value from jsonb_array_elements(draft.payload->'items') loop
    insert into public.order_items (id, order_id, product_id, product_name, pack_size, unit_price_paise, quantity, line_total_paise)
    values ((item->>'id')::uuid, draft.id, (select id from public.products where id = (item->>'productId')::uuid), item->>'productName',
      (item->>'packSize')::integer, (item->>'unitPricePaise')::integer, (item->>'quantity')::integer,
      (item->>'lineTotalPaise')::integer);
  end loop;
  insert into public.payments (id, order_id, amount_paise, method, status, upi_id, transaction_ref, created_at, updated_at)
  values ((p->>'id')::uuid, draft.id, (p->>'amountPaise')::integer, p->>'method',
    'awaiting_verification', p->>'upiId', reference, now(), now());
  delete from public.order_drafts where id = draft_id;
end;
$$;
revoke all on function public.submit_order_draft(uuid, text) from public, anon, authenticated;
grant execute on function public.submit_order_draft(uuid, text) to service_role;

update public.settings set value = jsonb_set(value::jsonb, '{address}', '"Kakinada"'::jsonb)
where key = 'store' and value->>'address' = 'Godavari Delta, Rajahmundry, East Godavari, Andhra Pradesh 533101';
