-- =============================================================================
-- TailorDesk database integrity & RLS checks.
--
--   docker exec -i supabase_db_tailordesk psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/integrity.sql
--   (or: npm run test:db)
--
-- Runs inside a transaction that is rolled back, so it leaves no data behind.
-- Any failed expectation raises an exception and aborts the run.
-- =============================================================================
begin;

-- Two independent shop owners.
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@test.local', '{"full_name":"Owner A"}', now(), now()),
  ('bbbbbbbb-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-b@test.local', '{"full_name":"Owner B"}', now(), now());

create temporary table t_ids (k text primary key, v uuid) on commit drop;
grant all on t_ids to authenticated;

-- ---------------------------------------------------------------- owner A ---
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);

do $$
declare
  v_cust uuid; v_cust2 uuid; v_m1 uuid; v_m2 uuid; v_other_m uuid; v_order uuid;
  v_n int; v_latest boolean; v_bal numeric; v_status text;
begin
  -- settings row created by trigger
  select count(*) into v_n from public.shop_settings;
  if v_n <> 1 then raise exception 'expected 1 shop_settings row for owner A, got %', v_n; end if;

  insert into public.customers (full_name, phone) values ('Praveen Sharma', '9876543210') returning id into v_cust;
  insert into public.customers (full_name, phone) values ('Arjun Mehta', '9123456780') returning id into v_cust2;
  insert into t_ids values ('a_customer', v_cust);

  select customer_number into v_n from public.customers where id = v_cust2;
  if v_n <> 2 then raise exception 'customer numbers should be sequential, got %', v_n; end if;

  -- duplicate phone is rejected
  begin
    insert into public.customers (full_name, phone) values ('Someone Else', '9876543210');
    raise exception 'duplicate phone was accepted';
  exception when unique_violation then null;
  end;

  -- invalid Indian mobile number is rejected
  begin
    insert into public.customers (full_name, phone) values ('Bad Phone', '1234567890');
    raise exception 'invalid phone was accepted';
  exception when check_violation then null;
  end;

  -- versioning: two shirt records -> v1, v2
  insert into public.measurement_records (customer_id, garment_type, measurements)
  values (v_cust, 'shirt', '[{"key":"chest","label":"Chest","value":38.5}]') returning id into v_m1;
  insert into public.measurement_records (customer_id, garment_type, measurements)
  values (v_cust, 'shirt', '[{"key":"chest","label":"Chest","value":39}]') returning id into v_m2;

  select version_number into v_n from public.measurement_records where id = v_m2;
  if v_n <> 2 then raise exception 'expected version 2, got %', v_n; end if;

  select is_latest into v_latest from public.measurement_overview where id = v_m1;
  if v_latest then raise exception 'v1 should not be latest'; end if;
  select is_latest into v_latest from public.measurement_overview where id = v_m2;
  if not v_latest then raise exception 'v2 should be latest'; end if;

  -- a different garment starts its own history at v1
  insert into public.measurement_records (customer_id, garment_type, measurements)
  values (v_cust, 'trouser', '[]') returning id into v_other_m;
  select version_number into v_n from public.measurement_records where id = v_other_m;
  if v_n <> 1 then raise exception 'trouser should start at v1, got %', v_n; end if;

  -- custom garments are grouped by (case-insensitive) name
  insert into public.measurement_records (customer_id, garment_type, custom_garment_name, measurements)
  values (v_cust, 'custom', 'Pathani Suit', '[]');
  insert into public.measurement_records (customer_id, garment_type, custom_garment_name, measurements)
  values (v_cust, 'custom', 'pathani suit', '[]') returning id into v_other_m;
  select version_number into v_n from public.measurement_records where id = v_other_m;
  if v_n <> 2 then raise exception 'custom garment versioning failed, got %', v_n; end if;

  -- editing writes an audit log and keeps the previous values
  update public.measurement_records
     set measurements = '[{"key":"chest","label":"Chest","value":40}]', notes = 'Loose fit'
   where id = v_m2;
  select count(*) into v_n from public.measurement_audit_logs
   where measurement_record_id = v_m2 and previous_measurements -> 0 ->> 'value' = '39';
  if v_n <> 1 then raise exception 'audit log not written'; end if;

  -- identity of a record cannot change
  begin
    update public.measurement_records set garment_type = 'kurta' where id = v_m2;
    raise exception 'garment type change was accepted';
  exception when check_violation then null;
  end;

  -- measurement records cannot be deleted (no policy) -> 0 rows affected
  delete from public.measurement_records where id = v_m1;
  select count(*) into v_n from public.measurement_records where id = v_m1;
  if v_n <> 1 then raise exception 'measurement record was deleted'; end if;

  -- audit logs are append-only
  delete from public.measurement_audit_logs;
  select count(*) into v_n from public.measurement_audit_logs;
  if v_n = 0 then raise exception 'audit logs were deleted'; end if;

  -- cross-customer measurement on an order is rejected
  begin
    perform public.create_order(
      p_customer_id => v_cust2, p_garment_type => 'shirt', p_quantity => 1,
      p_order_date => current_date, p_delivery_date => current_date + 7,
      p_total_amount => 1000, p_measurement_record_id => v_m2);
    raise exception 'cross-customer measurement accepted by create_order';
  exception when check_violation then null;
  end;
  begin
    insert into public.orders (customer_id, measurement_record_id, garment_type, delivery_date, total_amount)
    values (v_cust2, v_m2, 'shirt', current_date + 7, 1000);
    raise exception 'cross-customer measurement accepted by direct insert';
  exception when foreign_key_violation then null;
  end;

  -- order with advance, in one transaction
  v_order := public.create_order(
    p_customer_id => v_cust, p_garment_type => 'shirt', p_quantity => 2,
    p_order_date => current_date, p_delivery_date => current_date + 5,
    p_total_amount => 2400, p_measurement_record_id => v_m2,
    p_advance_amount => 1000, p_advance_method => 'upi');
  insert into t_ids values ('a_order', v_order);

  select order_number into v_n from public.orders where id = v_order;
  if v_n <> 1001 then raise exception 'first order number should be 1001, got %', v_n; end if;

  select balance_due, payment_status into v_bal, v_status from public.order_overview where id = v_order;
  if v_bal <> 1400 or v_status <> 'partial' then
    raise exception 'expected balance 1400/partial, got %/%', v_bal, v_status;
  end if;

  -- an advance larger than the total rolls back the whole order
  begin
    perform public.create_order(
      p_customer_id => v_cust, p_garment_type => 'shirt', p_quantity => 1,
      p_order_date => current_date, p_delivery_date => current_date + 5,
      p_total_amount => 500, p_advance_amount => 800);
    raise exception 'over-advance accepted';
  exception when check_violation then null;
  end;
  select count(*) into v_n from public.orders;
  if v_n <> 1 then raise exception 'failed order was not rolled back (orders=%)', v_n; end if;

  -- overpayment rejected
  begin
    insert into public.order_payments (order_id, amount) values (v_order, 1500);
    raise exception 'overpayment accepted';
  exception when check_violation then null;
  end;

  insert into public.order_payments (order_id, amount, payment_method) values (v_order, 1400, 'cash');
  select balance_due, payment_status into v_bal, v_status from public.order_overview where id = v_order;
  if v_bal <> 0 or v_status <> 'paid' then raise exception 'expected fully paid, got %/%', v_bal, v_status; end if;

  -- total cannot drop below what has been paid
  begin
    update public.orders set total_amount = 2000 where id = v_order;
    raise exception 'total reduced below paid amount';
  exception when check_violation then null;
  end;

  -- delivered_at is stamped automatically
  update public.orders set order_status = 'delivered' where id = v_order;
  select count(*) into v_n from public.orders where id = v_order and delivered_at is not null;
  if v_n <> 1 then raise exception 'delivered_at not set'; end if;

  -- delivery before order date rejected
  begin
    insert into public.orders (customer_id, garment_type, order_date, delivery_date, total_amount)
    values (v_cust, 'shirt', current_date, current_date - 1, 100);
    raise exception 'delivery before order date accepted';
  exception when check_violation then null;
  end;

  -- dashboard stats come from real rows
  if (public.dashboard_stats() ->> 'total_customers')::int <> 2 then
    raise exception 'dashboard_stats total_customers wrong: %', public.dashboard_stats();
  end if;

  -- customer overview aggregates
  select total_orders into v_n from public.customer_overview where id = v_cust;
  if v_n <> 1 then raise exception 'customer_overview total_orders wrong: %', v_n; end if;

  raise notice 'owner A checks passed';
end $$;

-- ---------------------------------------------------------------- owner B ---
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);

do $$
declare
  v_a_cust uuid := (select v from t_ids where k = 'a_customer');
  v_a_order uuid := (select v from t_ids where k = 'a_order');
  v_n int;
  v_b_cust uuid;
begin
  -- B sees none of A's data, through tables or views
  select count(*) into v_n from public.customers;            if v_n <> 0 then raise exception 'RLS leak: customers'; end if;
  select count(*) into v_n from public.measurement_records;  if v_n <> 0 then raise exception 'RLS leak: measurements'; end if;
  select count(*) into v_n from public.measurement_audit_logs; if v_n <> 0 then raise exception 'RLS leak: audit'; end if;
  select count(*) into v_n from public.orders;               if v_n <> 0 then raise exception 'RLS leak: orders'; end if;
  select count(*) into v_n from public.order_payments;       if v_n <> 0 then raise exception 'RLS leak: payments'; end if;
  select count(*) into v_n from public.customer_overview;    if v_n <> 0 then raise exception 'RLS leak: customer_overview'; end if;
  select count(*) into v_n from public.order_overview;       if v_n <> 0 then raise exception 'RLS leak: order_overview'; end if;
  select count(*) into v_n from public.measurement_overview; if v_n <> 0 then raise exception 'RLS leak: measurement_overview'; end if;
  select count(*) into v_n from public.shop_settings;        if v_n <> 1 then raise exception 'B should see only own settings'; end if;
  if (public.dashboard_stats() ->> 'total_customers')::int <> 0 then raise exception 'RLS leak: dashboard_stats'; end if;

  -- B cannot modify A's rows (0 rows affected)
  update public.customers set full_name = 'Hacked' where id = v_a_cust;
  delete from public.orders where id = v_a_order;

  -- B cannot insert rows owned by A
  begin
    insert into public.customers (user_id, full_name, phone)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'Spoof', '9000000000');
    raise exception 'B inserted a row for A';
  exception when insufficient_privilege then null;
  end;

  -- B cannot attach a measurement / order / payment to A's customer
  begin
    insert into public.measurement_records (customer_id, garment_type) values (v_a_cust, 'shirt');
    raise exception 'B attached a measurement to A''s customer';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.order_payments (order_id, amount) values (v_a_order, 10);
    raise exception 'B attached a payment to A''s order';
  exception when foreign_key_violation then null;
  end;

  -- B can use the same phone number in their own shop (uniqueness is per owner)
  insert into public.customers (full_name, phone) values ('Praveen Sharma', '9876543210') returning id into v_b_cust;
  select customer_number into v_n from public.customers where id = v_b_cust;
  if v_n <> 1 then raise exception 'B customer numbering should start at 1, got %', v_n; end if;

  raise notice 'owner B isolation checks passed';
end $$;

-- A's data is untouched by B's attempts.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.customers where full_name = 'Hacked') then
    raise exception 'B modified A''s customer';
  end if;
  if not exists (select 1 from public.orders where id = (select v from t_ids where k = 'a_order')) then
    raise exception 'B deleted A''s order';
  end if;
  raise notice 'cross-tenant write checks passed';
end $$;

-- ------------------------------------------------------------------ anon ----
reset role;
set local role anon;
do $$
declare v_n int;
begin
  begin
    select count(*) into v_n from public.customers;
    raise exception 'anon could read customers';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.dashboard_stats();
    raise exception 'anon could call dashboard_stats';
  exception when insufficient_privilege then null;
  end;
  raise notice 'anonymous access checks passed';
end $$;

reset role;
rollback;
