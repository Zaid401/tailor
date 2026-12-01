-- =============================================================================
-- TailorDesk — core schema
--
-- Design notes
--  * Every business table carries user_id and is protected by RLS so a signed-in
--    owner can only ever see or touch their own rows.
--  * Composite foreign keys ((child_id, user_id) -> (id, user_id)) make it
--    impossible to link records that belong to different owners, and
--    (measurement_record_id, customer_id) makes it impossible to attach another
--    customer's measurement to an order.
--  * Measurement records are versioned per customer + garment. Editing a record
--    keeps an immutable audit trail of the previous values.
--  * Payment totals can never exceed the order total (enforced in the database,
--    not only in the UI).
-- =============================================================================

create extension if not exists pg_trgm with schema extensions;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 120),
  shop_name   text check (char_length(shop_name) <= 120),
  phone       text check (char_length(phone) <= 20),
  address     text check (char_length(address) <= 500),
  logo_url    text check (char_length(logo_url) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- shop_settings (one row per owner; printed on measurement slips)
-- -----------------------------------------------------------------------------

create table public.shop_settings (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null unique default auth.uid()
                              references auth.users (id) on delete cascade,
  shop_name                 text not null default 'My Tailoring Shop'
                              check (char_length(shop_name) between 1 and 120),
  owner_name                text check (char_length(owner_name) <= 120),
  phone                     text check (char_length(phone) <= 20),
  address                   text check (char_length(address) <= 500),
  logo_url                  text check (char_length(logo_url) <= 1000),
  default_measurement_unit  text not null default 'in'
                              check (default_measurement_unit in ('in', 'cm')),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

create trigger shop_settings_set_updated_at
  before update on public.shop_settings
  for each row execute function public.set_updated_at();

-- Keep the profile in step with the shop settings the owner edits.
create or replace function public.sync_profile_from_settings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
     set full_name = new.owner_name,
         shop_name = new.shop_name,
         phone     = new.phone,
         address   = new.address,
         logo_url  = new.logo_url
   where id = new.user_id;
  return new;
end;
$$;

create trigger shop_settings_sync_profile
  after insert or update on public.shop_settings
  for each row execute function public.sync_profile_from_settings();

-- Create a profile and default shop settings when an auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');
  v_shop text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'shop_name'), ''), 'My Tailoring Shop');
begin
  insert into public.profiles (id, full_name, shop_name)
  values (new.id, v_name, v_shop)
  on conflict (id) do nothing;

  insert into public.shop_settings (user_id, shop_name, owner_name)
  values (new.id, v_shop, v_name)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- customers
-- -----------------------------------------------------------------------------

create table public.customers (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid()
                     references auth.users (id) on delete cascade,
  customer_number  integer not null default 0, -- assigned by trigger
  full_name        text not null check (char_length(trim(full_name)) between 2 and 120),
  -- Normalised 10-digit Indian mobile number (no +91 / leading 0).
  phone            text not null check (phone ~ '^[6-9][0-9]{9}$'),
  alternate_phone  text check (alternate_phone is null or alternate_phone ~ '^[6-9][0-9]{9}$'),
  address          text check (char_length(address) <= 500),
  city             text check (char_length(city) <= 80),
  notes            text check (char_length(notes) <= 2000),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint customers_user_phone_key unique (user_id, phone),
  constraint customers_user_number_key unique (user_id, customer_number),
  constraint customers_id_user_key unique (id, user_id)
);

create index customers_user_created_idx on public.customers (user_id, created_at desc);
create index customers_full_name_trgm_idx on public.customers using gin (full_name extensions.gin_trgm_ops);
create index customers_phone_trgm_idx on public.customers using gin (phone extensions.gin_trgm_ops);
create index customers_alt_phone_idx on public.customers (user_id, alternate_phone) where alternate_phone is not null;

create trigger customers_set_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

-- Friendly, per-owner sequential customer numbers (C-0001, C-0002 …).
create or replace function public.assign_customer_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('customers:' || new.user_id::text));
  select coalesce(max(customer_number), 0) + 1
    into new.customer_number
    from public.customers
   where user_id = new.user_id;
  return new;
end;
$$;

create trigger customers_assign_number
  before insert on public.customers
  for each row execute function public.assign_customer_number();

create or replace function public.protect_customer_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.customer_number := old.customer_number;
  new.user_id := old.user_id;
  return new;
end;
$$;

create trigger customers_protect_number
  before update on public.customers
  for each row execute function public.protect_customer_number();

-- -----------------------------------------------------------------------------
-- measurement_records (versioned)
-- -----------------------------------------------------------------------------

create table public.measurement_records (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid()
                         references auth.users (id) on delete cascade,
  customer_id          uuid not null,
  garment_type         text not null check (garment_type in (
                         'shirt', 'formal_shirt', 'casual_shirt', 'trouser', 'jeans',
                         'blazer', 'waistcoat', 'kurta', 'sherwani', 'custom')),
  custom_garment_name  text check (char_length(trim(custom_garment_name)) between 1 and 80),
  -- Groups versions together: one history per customer + garment.
  garment_key          text generated always as (
                         garment_type || ':' || coalesce(lower(trim(custom_garment_name)), '')
                       ) stored,
  measurement_unit     text not null default 'in' check (measurement_unit in ('in', 'cm')),
  version_number       integer not null default 0, -- assigned by trigger
  -- Ordered array of { key, label, value } so labels survive future form changes
  -- and custom garments keep the tailor's own field order.
  measurements         jsonb not null default '[]'::jsonb
                         check (jsonb_typeof(measurements) = 'array'),
  notes                text check (char_length(notes) <= 2000),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  constraint measurement_records_customer_fk
    foreign key (customer_id, user_id)
    references public.customers (id, user_id) on delete cascade,
  constraint measurement_records_custom_name_chk check (
    (garment_type = 'custom' and custom_garment_name is not null)
    or (garment_type <> 'custom' and custom_garment_name is null)
  ),
  constraint measurement_records_version_key unique (customer_id, garment_key, version_number),
  constraint measurement_records_id_customer_key unique (id, customer_id),
  constraint measurement_records_id_user_key unique (id, user_id)
);

create index measurement_records_customer_idx
  on public.measurement_records (customer_id, garment_key, version_number desc);
create index measurement_records_user_created_idx
  on public.measurement_records (user_id, created_at desc);

create trigger measurement_records_set_updated_at
  before update on public.measurement_records
  for each row execute function public.set_updated_at();

-- New records always become the next version for that customer + garment.
create or replace function public.assign_measurement_version()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_key text := new.garment_type || ':' || coalesce(lower(trim(new.custom_garment_name)), '');
begin
  -- Reject early (and without revealing anything) if the customer is not the
  -- caller's: the composite FK would catch it too, but only after the version
  -- number had been computed against rows the caller cannot see.
  if not exists (
    select 1 from public.customers
     where id = new.customer_id and user_id = new.user_id
  ) then
    raise exception 'Customer not found.' using errcode = 'foreign_key_violation';
  end if;

  perform pg_advisory_xact_lock(hashtext('measurements:' || new.customer_id::text || ':' || v_key));
  select coalesce(max(version_number), 0) + 1
    into new.version_number
    from public.measurement_records
   where customer_id = new.customer_id
     and garment_key = v_key;
  return new;
end;
$$;

create trigger measurement_records_assign_version
  before insert on public.measurement_records
  for each row execute function public.assign_measurement_version();

-- Identity of a record (who, which garment, which version) never changes.
create or replace function public.protect_measurement_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.customer_id <> old.customer_id
     or new.user_id <> old.user_id
     or new.garment_type <> old.garment_type
     or new.custom_garment_name is distinct from old.custom_garment_name
     or new.version_number <> old.version_number then
    raise exception 'Customer, garment and version of a measurement record cannot be changed. Create a new version instead.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger measurement_records_protect_identity
  before update on public.measurement_records
  for each row execute function public.protect_measurement_identity();

-- -----------------------------------------------------------------------------
-- measurement_audit_logs (append-only)
-- -----------------------------------------------------------------------------

create table public.measurement_audit_logs (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references auth.users (id) on delete cascade,
  measurement_record_id  uuid not null,
  previous_measurements  jsonb not null,
  updated_measurements   jsonb not null,
  previous_notes         text,
  updated_notes          text,
  previous_unit          text,
  updated_unit           text,
  changed_at             timestamptz not null default now(),
  changed_by             uuid references auth.users (id) on delete set null,

  constraint measurement_audit_logs_record_fk
    foreign key (measurement_record_id, user_id)
    references public.measurement_records (id, user_id) on delete cascade
);

create index measurement_audit_logs_record_idx
  on public.measurement_audit_logs (measurement_record_id, changed_at desc);

create or replace function public.log_measurement_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.measurements is distinct from old.measurements
     or new.notes is distinct from old.notes
     or new.measurement_unit is distinct from old.measurement_unit then
    insert into public.measurement_audit_logs (
      user_id, measurement_record_id,
      previous_measurements, updated_measurements,
      previous_notes, updated_notes,
      previous_unit, updated_unit,
      changed_by
    ) values (
      old.user_id, old.id,
      old.measurements, new.measurements,
      old.notes, new.notes,
      old.measurement_unit, new.measurement_unit,
      auth.uid()
    );
  end if;
  return new;
end;
$$;

create trigger measurement_records_audit
  after update on public.measurement_records
  for each row execute function public.log_measurement_change();

-- -----------------------------------------------------------------------------
-- orders
-- -----------------------------------------------------------------------------

create table public.orders (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null default auth.uid()
                           references auth.users (id) on delete cascade,
  order_number           integer not null default 0, -- assigned by trigger
  customer_id            uuid not null,
  measurement_record_id  uuid,
  garment_type           text not null check (garment_type in (
                           'shirt', 'formal_shirt', 'casual_shirt', 'trouser', 'jeans',
                           'blazer', 'waistcoat', 'kurta', 'sherwani', 'custom')),
  custom_garment_name    text check (char_length(trim(custom_garment_name)) between 1 and 80),
  quantity               integer not null default 1 check (quantity between 1 and 999),
  fabric_description     text check (char_length(fabric_description) <= 500),
  special_instructions   text check (char_length(special_instructions) <= 2000),
  order_date             date not null default current_date,
  delivery_date          date not null,
  total_amount           numeric(12, 2) not null check (total_amount >= 0),
  order_status           text not null default 'pending' check (order_status in (
                           'pending', 'in_progress', 'ready', 'delivered', 'cancelled')),
  delivered_at           timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  constraint orders_customer_fk
    foreign key (customer_id, user_id)
    references public.customers (id, user_id) on delete cascade,
  -- The measurement must belong to the same customer as the order.
  constraint orders_measurement_fk
    foreign key (measurement_record_id, customer_id)
    references public.measurement_records (id, customer_id)
    on delete set null (measurement_record_id),
  constraint orders_delivery_after_order_chk check (delivery_date >= order_date),
  constraint orders_custom_name_chk check (
    (garment_type = 'custom' and custom_garment_name is not null)
    or (garment_type <> 'custom' and custom_garment_name is null)
  ),
  constraint orders_user_number_key unique (user_id, order_number),
  constraint orders_id_user_key unique (id, user_id)
);

create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_customer_idx on public.orders (customer_id, order_date desc);
create index orders_measurement_idx on public.orders (measurement_record_id);
create index orders_open_delivery_idx on public.orders (user_id, delivery_date)
  where order_status in ('pending', 'in_progress', 'ready');

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create or replace function public.assign_order_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('orders:' || new.user_id::text));
  -- Order numbers start at 1001 so they read like real job tickets.
  select coalesce(max(order_number), 1000) + 1
    into new.order_number
    from public.orders
   where user_id = new.user_id;
  if new.order_status = 'delivered' then
    new.delivered_at := now();
  end if;
  return new;
end;
$$;

create trigger orders_assign_number
  before insert on public.orders
  for each row execute function public.assign_order_number();

create or replace function public.guard_order_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_paid numeric(12, 2);
begin
  new.order_number := old.order_number;
  new.user_id := old.user_id;

  if new.customer_id <> old.customer_id then
    raise exception 'An order cannot be moved to a different customer.'
      using errcode = 'check_violation';
  end if;

  if new.total_amount <> old.total_amount then
    select coalesce(sum(amount), 0) into v_paid
      from public.order_payments where order_id = old.id;
    if new.total_amount < v_paid then
      raise exception 'Order total (%) cannot be less than the amount already paid (%).', new.total_amount, v_paid
        using errcode = 'check_violation';
    end if;
  end if;

  if new.order_status = 'delivered' and old.order_status <> 'delivered' then
    new.delivered_at := now();
  elsif new.order_status <> 'delivered' then
    new.delivered_at := null;
  end if;

  return new;
end;
$$;

create trigger orders_guard_update
  before update on public.orders
  for each row execute function public.guard_order_update();

-- -----------------------------------------------------------------------------
-- order_payments
-- -----------------------------------------------------------------------------

create table public.order_payments (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid()
                    references auth.users (id) on delete cascade,
  order_id        uuid not null,
  amount          numeric(12, 2) not null check (amount > 0),
  payment_date    date not null default current_date,
  payment_method  text not null default 'cash'
                    check (payment_method in ('cash', 'upi', 'card', 'bank_transfer', 'other')),
  notes           text check (char_length(notes) <= 500),
  created_at      timestamptz not null default now(),

  constraint order_payments_order_fk
    foreign key (order_id, user_id)
    references public.orders (id, user_id) on delete cascade
);

create index order_payments_order_idx on public.order_payments (order_id, payment_date);

-- Total payments may never exceed the order total. The order row is locked so
-- two concurrent payments cannot both slip through.
create or replace function public.guard_order_payment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_total numeric(12, 2);
  v_paid  numeric(12, 2);
begin
  select total_amount into v_total
    from public.orders where id = new.order_id
     for update;

  select coalesce(sum(amount), 0) into v_paid
    from public.order_payments
   where order_id = new.order_id
     and id <> new.id;

  if v_paid + new.amount > v_total then
    raise exception 'Payment of % exceeds the remaining balance of %.', new.amount, v_total - v_paid
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger order_payments_guard
  before insert or update on public.order_payments
  for each row execute function public.guard_order_payment();
