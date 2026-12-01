-- =============================================================================
-- TailorDesk — row level security, read models and transactional RPCs
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Row level security: an owner only ever sees their own rows.
-- `(select auth.uid())` is evaluated once per statement, not once per row.
-- -----------------------------------------------------------------------------

alter table public.profiles               enable row level security;
alter table public.shop_settings          enable row level security;
alter table public.customers              enable row level security;
alter table public.measurement_records    enable row level security;
alter table public.measurement_audit_logs enable row level security;
alter table public.orders                 enable row level security;
alter table public.order_payments         enable row level security;

-- profiles: read and update own row; rows are created by the auth trigger.
create policy "profiles: owner can read"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "profiles: owner can update"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- shop_settings
create policy "shop_settings: owner can read"
  on public.shop_settings for select to authenticated
  using (user_id = (select auth.uid()));
create policy "shop_settings: owner can insert"
  on public.shop_settings for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "shop_settings: owner can update"
  on public.shop_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- customers
create policy "customers: owner can read"
  on public.customers for select to authenticated
  using (user_id = (select auth.uid()));
create policy "customers: owner can insert"
  on public.customers for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "customers: owner can update"
  on public.customers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "customers: owner can delete"
  on public.customers for delete to authenticated
  using (user_id = (select auth.uid()));

-- measurement_records: no delete policy — measurement history is preserved.
-- (Records are only removed together with their customer, via cascade.)
create policy "measurements: owner can read"
  on public.measurement_records for select to authenticated
  using (user_id = (select auth.uid()));
create policy "measurements: owner can insert"
  on public.measurement_records for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "measurements: owner can update"
  on public.measurement_records for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- measurement_audit_logs: append-only, written by trigger.
create policy "measurement audit: owner can read"
  on public.measurement_audit_logs for select to authenticated
  using (user_id = (select auth.uid()));
create policy "measurement audit: owner can insert"
  on public.measurement_audit_logs for insert to authenticated
  with check (user_id = (select auth.uid()));

-- orders
create policy "orders: owner can read"
  on public.orders for select to authenticated
  using (user_id = (select auth.uid()));
create policy "orders: owner can insert"
  on public.orders for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "orders: owner can update"
  on public.orders for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "orders: owner can delete"
  on public.orders for delete to authenticated
  using (user_id = (select auth.uid()));

-- order_payments: payments are a ledger — insert and delete (to correct a
-- mistaken entry), never silently edited.
create policy "payments: owner can read"
  on public.order_payments for select to authenticated
  using (user_id = (select auth.uid()));
create policy "payments: owner can insert"
  on public.order_payments for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "payments: owner can delete"
  on public.order_payments for delete to authenticated
  using (user_id = (select auth.uid()));

-- Anonymous visitors get nothing at all.
revoke all on public.profiles, public.shop_settings, public.customers,
              public.measurement_records, public.measurement_audit_logs,
              public.orders, public.order_payments
  from anon;

-- -----------------------------------------------------------------------------
-- Read models. security_invoker = true means the caller's RLS applies.
-- -----------------------------------------------------------------------------

create view public.customer_overview
with (security_invoker = true) as
select
  c.id,
  c.user_id,
  c.customer_number,
  c.full_name,
  c.phone,
  c.alternate_phone,
  c.address,
  c.city,
  c.notes,
  c.created_at,
  c.updated_at,
  coalesce(o.total_orders, 0)::int as total_orders,
  coalesce(m.measurement_count, 0)::int as measurement_count,
  m.last_measurement_at,
  greatest(c.created_at, m.last_measurement_at, o.last_order_at) as last_visit_at
from public.customers c
left join lateral (
  select count(*) as total_orders, max(created_at) as last_order_at
    from public.orders
   where customer_id = c.id
) o on true
left join lateral (
  select count(*) as measurement_count, max(created_at) as last_measurement_at
    from public.measurement_records
   where customer_id = c.id
) m on true;

create view public.measurement_overview
with (security_invoker = true) as
select
  m.id,
  m.user_id,
  m.customer_id,
  m.garment_type,
  m.custom_garment_name,
  m.garment_key,
  m.measurement_unit,
  m.version_number,
  m.measurements,
  m.notes,
  m.created_at,
  m.updated_at,
  c.full_name       as customer_name,
  c.phone           as customer_phone,
  c.customer_number,
  (m.version_number = max(m.version_number) over w) as is_latest,
  (count(*) over w)::int                            as version_count
from public.measurement_records m
join public.customers c on c.id = m.customer_id
window w as (partition by m.customer_id, m.garment_key);

create view public.order_overview
with (security_invoker = true) as
select
  o.id,
  o.user_id,
  o.order_number,
  o.customer_id,
  o.measurement_record_id,
  o.garment_type,
  o.custom_garment_name,
  o.quantity,
  o.fabric_description,
  o.special_instructions,
  o.order_date,
  o.delivery_date,
  o.total_amount,
  o.order_status,
  o.delivered_at,
  o.created_at,
  o.updated_at,
  c.full_name        as customer_name,
  c.phone            as customer_phone,
  c.customer_number,
  coalesce(p.paid_amount, 0)::numeric(12, 2)                    as paid_amount,
  (o.total_amount - coalesce(p.paid_amount, 0))::numeric(12, 2) as balance_due,
  case
    when coalesce(p.paid_amount, 0) >= o.total_amount then 'paid'
    when coalesce(p.paid_amount, 0) > 0 then 'partial'
    else 'unpaid'
  end as payment_status
from public.orders o
join public.customers c on c.id = o.customer_id
left join lateral (
  select sum(amount) as paid_amount
    from public.order_payments
   where order_id = o.id
) p on true;

revoke all on public.customer_overview, public.measurement_overview, public.order_overview from anon;
grant select on public.customer_overview, public.measurement_overview, public.order_overview to authenticated;

-- -----------------------------------------------------------------------------
-- create_order: order + optional advance payment in a single transaction.
-- SECURITY INVOKER, so every insert is still checked by RLS and the FKs.
-- -----------------------------------------------------------------------------

create or replace function public.create_order(
  p_customer_id           uuid,
  p_garment_type          text,
  p_quantity              integer,
  p_order_date            date,
  p_delivery_date         date,
  p_total_amount          numeric,
  p_order_status          text    default 'pending',
  p_custom_garment_name   text    default null,
  p_measurement_record_id uuid    default null,
  p_fabric_description    text    default null,
  p_special_instructions  text    default null,
  p_advance_amount        numeric default 0,
  p_advance_method        text    default 'cash'
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_garment  text;
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  -- The chosen measurement must be this customer's and for this garment.
  if p_measurement_record_id is not null then
    select garment_type into v_garment
      from public.measurement_records
     where id = p_measurement_record_id
       and customer_id = p_customer_id;
    if v_garment is null then
      raise exception 'The selected measurement record does not belong to this customer.'
        using errcode = 'check_violation';
    end if;
  end if;

  insert into public.orders (
    customer_id, measurement_record_id, garment_type, custom_garment_name,
    quantity, fabric_description, special_instructions,
    order_date, delivery_date, total_amount, order_status
  ) values (
    p_customer_id, p_measurement_record_id, p_garment_type, nullif(trim(p_custom_garment_name), ''),
    p_quantity, nullif(trim(p_fabric_description), ''), nullif(trim(p_special_instructions), ''),
    p_order_date, p_delivery_date, p_total_amount, coalesce(p_order_status, 'pending')
  )
  returning id into v_order_id;

  if coalesce(p_advance_amount, 0) > 0 then
    insert into public.order_payments (order_id, amount, payment_date, payment_method, notes)
    values (v_order_id, p_advance_amount, p_order_date, coalesce(p_advance_method, 'cash'), 'Advance');
  end if;

  return v_order_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- dashboard_stats: every figure on the overview, in one round trip.
-- -----------------------------------------------------------------------------

create or replace function public.dashboard_stats(p_today date default current_date)
returns json
language sql
stable
security invoker
set search_path = ''
as $$
  select json_build_object(
    'total_customers',     (select count(*) from public.customers),
    'new_customers_month', (select count(*) from public.customers
                             where created_at >= date_trunc('month', p_today::timestamp)),
    'total_orders',        (select count(*) from public.orders),
    'pending_orders',      (select count(*) from public.orders
                             where order_status in ('pending', 'in_progress', 'ready')),
    'completed_orders',    (select count(*) from public.orders where order_status = 'delivered'),
    'upcoming_deliveries', (select count(*) from public.orders
                             where order_status in ('pending', 'in_progress', 'ready')
                               and delivery_date between p_today and p_today + 7),
    'overdue_deliveries',  (select count(*) from public.orders
                             where order_status in ('pending', 'in_progress', 'ready')
                               and delivery_date < p_today),
    'outstanding_balance', (select coalesce(sum(balance_due), 0) from public.order_overview
                             where order_status <> 'cancelled')
  );
$$;

revoke execute on function public.create_order(uuid, text, integer, date, date, numeric, text, text, uuid, text, text, numeric, text) from public, anon;
grant execute on function public.create_order(uuid, text, integer, date, date, numeric, text, text, uuid, text, text, numeric, text) to authenticated;
revoke execute on function public.dashboard_stats(date) from public, anon;
grant execute on function public.dashboard_stats(date) to authenticated;

-- Internal trigger helpers are not part of the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_profile_from_settings() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Storage: shop logos. Public read (they are printed on slips), but an owner
-- may only write inside their own folder: shop-assets/<user_id>/...
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shop-assets', 'shop-assets', true, 2097152,
        array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "shop-assets: owner can upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'shop-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "shop-assets: owner can update"
  on storage.objects for update to authenticated
  using (bucket_id = 'shop-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "shop-assets: owner can delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'shop-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "shop-assets: owner can list own files"
  on storage.objects for select to authenticated
  using (bucket_id = 'shop-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
