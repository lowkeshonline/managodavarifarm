-- Run against a disposable database after all migrations.
begin;
do $$
declare
  oid uuid := gen_random_uuid();
  number_key text := 'test-' || oid;
  payload jsonb := jsonb_build_object(
    'order', jsonb_build_object('customerName','Test', 'customerPhone','9000000000',
      'deliveryAddress','Test address', 'latitude',17, 'longitude',82,
      'subtotalPaise',100, 'deliveryFeePaise',0, 'totalPaise',100, 'paymentMethod','upi'),
    'payment', jsonb_build_object('id',gen_random_uuid(), 'amountPaise',100, 'method','upi', 'upiId','test@bank'),
    'items',jsonb_build_array(jsonb_build_object('id',gen_random_uuid(), 'productName','Eggs',
      'packSize',6, 'quantity',1, 'unitPricePaise',100, 'lineTotalPaise',100)));
begin
  insert into public.order_drafts values (oid, number_key, payload, now());
  assert public.record_payment_reference(oid, '12345678') = 'created';
  assert public.record_payment_reference(oid, '12345678') = 'unchanged';
  assert public.record_payment_reference(oid, '12345679') = 'updated';
  assert (select count(*) from public.order_items where order_id = oid) = 1;
  begin
    insert into public.order_drafts values (gen_random_uuid(), number_key, payload, now());
    raise exception 'Promoted order number reused';
  exception when unique_violation then null;
  end;
  update public.orders set order_status = 'cancelled' where id = oid;
  assert public.record_payment_reference(oid, '99999999') = 'closed';
  update public.orders set order_status = 'pending' where id = oid;
  update public.payments set status = 'paid' where order_id = oid;
  assert public.record_payment_reference(oid, '99999999') = 'closed';
  assert (select transaction_ref from public.payments where order_id = oid) = '12345679';
  assert (select payment_status from public.orders where id = oid) = 'paid';
  assert not has_function_privilege('anon', 'public.record_payment_reference(uuid,text)', 'execute');
end;
$$;
rollback;
