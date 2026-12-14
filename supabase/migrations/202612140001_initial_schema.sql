-- COWLY initial schema (Phase 1). PostgreSQL / Supabase.
create extension if not exists pgcrypto;

create type public.user_role as enum
  ('farmer','farm_owner','veterinarian','dairy_company','supplier','agri_manager','platform_admin');
create type public.farm_member_role as enum ('owner','admin','worker','veterinarian','viewer');
create type public.cow_status as enum
  ('active','pregnant','dry','sick','sold','archived','deceased');
create type public.milk_session as enum ('morning','evening','other');
create type public.payment_status as enum ('pending','approved','rejected','cancelled');
create type public.subscription_status as enum
  ('trialing','active','past_due','cancelled','expired');
create type public.plan_code as enum ('free','starter','pro','enterprise');
create type public.order_status as enum
  ('pending','confirmed','shipped','delivered','cancelled');

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- identity / organizations / farms ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, avatar_url text, phone text,
  role public.user_role not null default 'farmer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null, owner_id uuid not null references public.profiles(id),
  country text, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member','viewer')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create table public.farms (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  owner_id uuid not null references public.profiles(id),
  name text not null, country text, city text, address text,
  latitude double precision, longitude double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.farm_members (
  farm_id uuid not null references public.farms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.farm_member_role not null default 'worker',
  created_at timestamptz not null default now(),
  primary key (farm_id, user_id)
);
create index farms_owner_idx on public.farms(owner_id);
create index farm_members_user_idx on public.farm_members(user_id);

-- ---------- cows ----------
create table public.cows (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  tag_number text not null, name text, breed text,
  sex text not null default 'female' check (sex in ('female','male')),
  birth_date date, weight_kg numeric check (weight_kg is null or weight_kg > 0),
  rfid text, sire_id uuid references public.cows(id) on delete set null,
  dam_id uuid references public.cows(id) on delete set null,
  purchase_date date, purchase_price numeric check (purchase_price is null or purchase_price >= 0),
  photo_url text, notes text,
  status public.cow_status not null default 'active',
  client_mutation_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (farm_id, tag_number),
  unique (farm_id, client_mutation_id)
);
create index cows_farm_status_idx on public.cows(farm_id, status);
create table public.cow_attachments (
  id uuid primary key default gen_random_uuid(),
  cow_id uuid not null references public.cows(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  storage_path text not null, kind text not null default 'photo',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ---------- milk ----------
create table public.milk_records (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  cow_id uuid references public.cows(id) on delete set null,
  recorded_on date not null default current_date,
  session public.milk_session not null default 'morning',
  quantity_liters numeric not null check (quantity_liters >= 0),
  fat_percent numeric check (fat_percent is null or fat_percent between 0 and 100),
  protein_percent numeric check (protein_percent is null or protein_percent between 0 and 100),
  somatic_cell_count integer check (somatic_cell_count is null or somatic_cell_count >= 0),
  temperature_c numeric, notes text,
  client_mutation_id text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (farm_id, client_mutation_id)
);
create index milk_farm_date_idx on public.milk_records(farm_id, recorded_on desc);
create index milk_cow_date_idx on public.milk_records(cow_id, recorded_on desc);

-- ---------- health / vet ----------
create table public.health_records (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  cow_id uuid not null references public.cows(id) on delete cascade,
  kind text not null check (kind in ('checkup','illness','treatment','vaccination','visit','note')),
  title text not null, description text,
  recorded_on date not null default current_date,
  follow_up_on date,
  veterinarian_id uuid references public.profiles(id),
  attachment_path text, client_mutation_id text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (farm_id, client_mutation_id)
);
create index health_farm_followup_idx on public.health_records(farm_id, follow_up_on);
create table public.vaccinations (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  cow_id uuid not null references public.cows(id) on delete cascade,
  vaccine_name text not null, administered_on date not null,
  next_due_on date, batch_number text, notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.treatments (
  id uuid primary key default gen_random_uuid(),
  health_record_id uuid references public.health_records(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  cow_id uuid not null references public.cows(id) on delete cascade,
  medicine_name text not null, dosage text, starts_on date, ends_on date,
  prescribed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.vet_visits (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  veterinarian_id uuid not null references public.profiles(id),
  scheduled_at timestamptz not null, reason text,
  status text not null default 'scheduled'
    check (status in ('scheduled','completed','cancelled')),
  report text, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.vet_farm_links (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  veterinarian_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','revoked')),
  approved_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (farm_id, veterinarian_id)
);
create table public.dairy_company_links (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  company_user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','revoked')),
  contract_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (farm_id, company_user_id)
);

-- ---------- breeding ----------
create table public.breeding_events (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  cow_id uuid not null references public.cows(id) on delete cascade,
  kind text not null check (kind in ('insemination','pregnancy_check','calving','dry_off')),
  event_date date not null, sire_id uuid references public.cows(id) on delete set null,
  sire_name text, expected_calving_on date, result text, notes text,
  calf_id uuid references public.cows(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index breeding_expected_idx on public.breeding_events(farm_id, expected_calving_on);

-- ---------- feed / inventory ----------
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references public.farms(id) on delete cascade,
  name text not null, phone text, country text, notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.feed_items (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  name text not null, unit text not null default 'kg',
  quantity numeric not null default 0 check (quantity >= 0),
  low_stock_threshold numeric check (low_stock_threshold is null or low_stock_threshold >= 0),
  unit_price numeric check (unit_price is null or unit_price >= 0),
  supplier_id uuid references public.suppliers(id) on delete set null,
  purchased_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.feed_consumption (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  feed_item_id uuid not null references public.feed_items(id) on delete cascade,
  cow_id uuid references public.cows(id) on delete set null,
  quantity numeric not null check (quantity > 0),
  consumed_on date not null default current_date,
  created_at timestamptz not null default now()
);
create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  name text not null, category text, quantity numeric not null default 0,
  unit text, low_stock_threshold numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- finance ----------
create table public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  cow_id uuid references public.cows(id) on delete set null,
  kind text not null check (kind in
    ('income','expense','sale','purchase','salary','milk_sale')),
  category text, amount numeric not null check (amount >= 0),
  currency text not null default 'SYP',
  occurred_on date not null default current_date, notes text,
  client_mutation_id text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (farm_id, client_mutation_id)
);
create index finance_farm_date_idx on public.finance_transactions(farm_id, occurred_on desc);
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references public.farms(id) on delete set null,
  issuer_id uuid references public.profiles(id),
  recipient_name text, number text,
  total numeric not null check (total >= 0), currency text not null default 'SYP',
  status text not null default 'draft'
    check (status in ('draft','issued','paid','overdue','cancelled')),
  issued_on date, due_on date, pdf_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.milk_deliveries (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  dairy_link_id uuid references public.dairy_company_links(id) on delete set null,
  quantity_liters numeric not null check (quantity_liters >= 0),
  fat_percent numeric, protein_percent numeric,
  delivered_on date not null default current_date,
  invoice_id uuid references public.invoices(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- market ----------
create table public.market_products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in
    ('feed','milking_equipment','farm_equipment','cow_supplies','sensors',
     'vet_services','agri_services','dairy_products','cattle')),
  name text not null, description text,
  price numeric not null check (price >= 0), currency text not null default 'SYP',
  stock integer not null default 0 check (stock >= 0),
  country text, image_paths text[] not null default '{}', video_path text,
  status text not null default 'draft'
    check (status in ('draft','pending_review','published','suspended','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index market_status_category_idx on public.market_products(status, category);
create table public.market_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.market_products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create table public.market_orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id),
  seller_id uuid not null references public.profiles(id),
  status public.order_status not null default 'pending',
  total numeric not null check (total >= 0), currency text not null default 'SYP',
  notes text, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.market_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.market_orders(id) on delete cascade,
  product_id uuid not null references public.market_products(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric not null check (unit_price >= 0)
);

-- ---------- plans / subscriptions / sham cash ----------
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  code public.plan_code not null unique,
  name_ar text not null, name_en text not null, description_ar text,
  -- Price is set by the platform admin. Seeded as 0 / not configured:
  -- no price is invented in code or seed data.
  price numeric not null default 0 check (price >= 0),
  currency text not null default 'SYP',
  price_configured boolean not null default false,
  billing_period_days integer not null default 30 check (billing_period_days > 0),
  limits jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.feature_flags (
  key text primary key, description_ar text,
  enabled_for_plans public.plan_code[] not null default '{}',
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references public.farms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.plans(id),
  status public.subscription_status not null default 'trialing',
  starts_at timestamptz not null default now(), ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_user_status_idx on public.subscriptions(user_id, status);
create table public.sham_cash_settings (
  id uuid primary key default gen_random_uuid(),
  qr_image_url text, beneficiary_name text, instructions_ar text,
  is_active boolean not null default true,
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  plan_id uuid not null references public.plans(id),
  method text not null default 'sham_cash_manual'
    check (method = 'sham_cash_manual'),
  amount numeric not null check (amount > 0), currency text not null,
  sender_name text not null, transaction_ref text not null,
  proof_path text not null,
  status public.payment_status not null default 'pending',
  rejection_reason text, admin_notes text,
  reviewed_by uuid references public.profiles(id), reviewed_at timestamptz,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (transaction_ref, sender_name)
);
create index payments_status_idx on public.payment_requests(status, created_at desc);
create index payments_user_idx on public.payment_requests(user_id, created_at desc);

-- ---------- notifications / cms / founder / audit / sync ----------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null, title_ar text not null, body_ar text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz, created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);
create table public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  push_enabled boolean not null default true,
  kinds jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null unique, platform text check (platform in ('ios','android')),
  created_at timestamptz not null default now()
);
create table public.cms_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, title_ar text not null, body_ar text,
  is_published boolean not null default false, sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null, kind text not null check (kind in ('image','video')),
  title_ar text, is_published boolean not null default false,
  sort_order integer not null default 0,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.founder_profile (
  id uuid primary key default gen_random_uuid(),
  full_name text not null default 'أحمد الحرك',
  title_en text not null default 'Founder of COWLY',
  photo_url text, bio_ar text, vision_ar text, mission_ar text,
  story_ar text, achievements_ar text, social_links jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null, entity text not null, entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_entity_idx on public.audit_logs(entity, entity_id, created_at desc);
create table public.sync_metadata (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  device_id text not null, last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, device_id)
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','organizations','farms','cows','milk_records','health_records',
    'vaccinations','treatments','vet_visits','vet_farm_links','dairy_company_links',
    'breeding_events','suppliers','feed_items','inventory_items',
    'finance_transactions','invoices','milk_deliveries','market_products',
    'market_orders','plans','feature_flags','subscriptions','sham_cash_settings',
    'payment_requests','notification_preferences','cms_pages','media_assets',
    'founder_profile','sync_metadata']
  loop
    execute format(
      'create trigger %I_set_updated_at before update on public.%I
       for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- Create a profile automatically on signup; role comes from signup metadata
-- but platform_admin can never be self-assigned.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare requested text := coalesce(new.raw_user_meta_data->>'role', 'farmer');
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, new.raw_user_meta_data->>'full_name',
    case when requested in ('farmer','farm_owner','veterinarian','dairy_company','supplier','agri_manager')
         then requested::public.user_role else 'farmer'::public.user_role end)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
