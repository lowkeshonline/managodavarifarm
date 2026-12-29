-- A promoted draft no longer occupies its unique order_drafts index entry.
-- Check after insert so a concurrent promotion has finished before this lookup.
create or replace function public.check_draft_number()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if exists (select 1 from public.orders where order_number = new.order_number) then
    raise unique_violation using message = 'Order number already exists';
  end if;
  return new;
end;
$$;
drop trigger if exists check_draft_number on public.order_drafts;
create trigger check_draft_number after insert on public.order_drafts
  for each row execute function public.check_draft_number();

-- Use the same lock order as the payments -> orders status trigger.
create or replace function public.record_payment_reference(target_id uuid, new_reference text)
returns text language plpgsql security invoker set search_path = public as $$
declare
  current_payment public.payments%rowtype;
begin
  perform 1 from public.order_drafts where id = target_id for update;
  if found then
    perform public.submit_order_draft(target_id, new_reference);
    return 'created';
  end if;

  select * into current_payment from public.payments where order_id = target_id for update;
  if not found then return 'missing'; end if;
  perform 1 from public.orders where id = target_id and order_status <> 'cancelled' for update;
  if not found or current_payment.status in ('paid', 'refunded') then
    return 'closed';
  end if;
  if current_payment.status = 'awaiting_verification'
     and current_payment.transaction_ref = new_reference then
    return 'unchanged';
  end if;
  update public.payments set transaction_ref = new_reference, status = 'awaiting_verification'
    where order_id = target_id;
  return 'updated';
end;
$$;
revoke all on function public.record_payment_reference(uuid, text) from public, anon, authenticated;
grant execute on function public.record_payment_reference(uuid, text) to service_role;
