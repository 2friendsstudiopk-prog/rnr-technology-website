-- RNR Technology marketplace — Postgres/Supabase target with Row Level Security
--
-- The running application uses Cloudflare D1, which has no row-level security.
-- There, every seller query is scoped by the seller id resolved from the session
-- in `lib/data/marketplace.ts`, and public reads go through a `public_catalog`
-- view that omits `asking_price`. This file is the equivalent database-level
-- enforcement for the documented Supabase/Postgres migration: apply it before
-- pointing the repository layer at Postgres.
--
-- Scope note: this file covers the legacy marketplace core (sellers, listings,
-- inventory, private inquiries, RLS and the public view). The later buyer-account,
-- US/UK market, multi-line quotation, messaging, email-outbox and private supplier
-- sourcing/feed additions live in `lib/db/schema.ts` and its idempotent migrations.
-- The public site now exposes only first-party products; regenerate this reference
-- from that schema before using Postgres in production.
--
-- Assumes the existing catalogue tables (`users`, `brands`, `categories`,
-- `products`) with uuid users and bigint catalogue ids.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables

create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users (id) on delete cascade,
  slug text not null unique,
  name text not null,
  description text not null default '',
  website text not null default '',
  phone text not null default '',
  email text not null default '',
  country text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  status_reason text not null default '',
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create table if not exists public.vendor_products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  slug text not null unique,
  sku text not null,
  name text not null,
  brand_id bigint not null references public.brands (id) on delete restrict,
  category_id bigint not null references public.categories (id) on delete restrict,
  model text not null default '',
  short_specs text not null default '',
  description text not null default '',
  features jsonb not null default '[]'::jsonb,
  specs jsonb not null default '[]'::jsonb,
  warranty text not null default '',
  condition text not null default 'New',
  country_of_stock text not null default '',
  asking_price numeric(12, 2),
  currency text not null default 'USD',
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'changes_requested', 'suspended')),
  status_reason text not null default '',
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (vendor_id, sku)
);

create table if not exists public.vendor_inventory (
  id uuid primary key default gen_random_uuid(),
  vendor_product_id uuid not null unique references public.vendor_products (id) on delete cascade,
  quantity integer not null default 0 check (quantity >= 0),
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.vendor_product_images (
  id uuid primary key default gen_random_uuid(),
  vendor_product_id uuid not null references public.vendor_products (id) on delete cascade,
  url text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.vendor_inquiries (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  vendor_product_id uuid references public.vendor_products (id) on delete set null,
  quote_request_id uuid not null references public.quote_requests (id) on delete cascade,
  product_name text not null default '',
  quantity integer not null default 1 check (quantity > 0),
  requirements text not null default '',
  status text not null default 'new' check (status in ('new', 'reviewing', 'quoted', 'closed')),
  vendor_response text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Reserved for marketplace settlement. No payment or commission logic reads it yet.
create table if not exists public.vendor_payout_settings (
  vendor_id uuid primary key references public.vendors (id) on delete cascade,
  payout_method text not null default 'bank_transfer',
  account_name text not null default '',
  bank_name text not null default '',
  account_last4 text not null default '',
  currency text not null default 'USD',
  tax_id text not null default '',
  billing_email text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists idx_vendor_products_vendor on public.vendor_products (vendor_id);
create index if not exists idx_vendor_products_status on public.vendor_products (status);
create index if not exists idx_vendor_inquiries_vendor on public.vendor_inquiries (vendor_id);
create index if not exists idx_vendor_inquiries_request on public.vendor_inquiries (quote_request_id);

-- ------------------------------------------------------- helper functions

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users u where u.id = auth.uid() and u.role = 'admin'
  );
$$;

create or replace function public.current_vendor_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select v.id from public.vendors v where v.user_id = auth.uid();
$$;

create or replace function public.vendor_is_approved(p_vendor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.vendors v where v.id = p_vendor_id and v.status = 'approved'
  );
$$;

create or replace function public.owns_listing(p_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.vendor_products vp
    join public.vendors v on v.id = vp.vendor_id
    where vp.id = p_listing_id and v.user_id = auth.uid()
  );
$$;

-- Sellers may edit their profile but never grant themselves approval.
create or replace function public.guard_vendor_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.status is distinct from old.status
       or new.status_reason is distinct from old.status_reason
       or new.approved_at is distinct from old.approved_at then
      raise exception 'Only an administrator can change seller status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists vendors_guard_status on public.vendors;
create trigger vendors_guard_status
before update on public.vendors
for each row execute function public.guard_vendor_status();

-- Sellers cannot move a listing to another vendor, nor publish it themselves.
create or replace function public.guard_listing_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.vendor_id is distinct from public.current_vendor_id() then
      raise exception 'Listings can only be created for your own seller profile';
    end if;
    new.status := 'pending';
    return new;
  end if;

  if new.vendor_id is distinct from old.vendor_id then
    raise exception 'The vendor of a listing cannot be changed';
  end if;
  if new.status is distinct from old.status and new.status <> 'pending' then
    raise exception 'Only an administrator can approve, reject or suspend a listing';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists vendor_products_guard on public.vendor_products;
create trigger vendor_products_guard
before insert or update on public.vendor_products
for each row execute function public.guard_listing_write();

-- Sellers may only annotate an inquiry, never re-route it.
create or replace function public.guard_inquiry_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if new.vendor_id is distinct from old.vendor_id
     or new.vendor_product_id is distinct from old.vendor_product_id
     or new.quote_request_id is distinct from old.quote_request_id
     or new.quantity is distinct from old.quantity then
    raise exception 'Inquiry routing fields are read-only for sellers';
  end if;
  if new.status not in ('new', 'reviewing', 'closed') then
    raise exception 'Sellers can only move an inquiry to reviewing or closed';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists vendor_inquiries_guard on public.vendor_inquiries;
create trigger vendor_inquiries_guard
before update on public.vendor_inquiries
for each row execute function public.guard_inquiry_write();

-- ------------------------------------------------------------- RLS setup

alter table public.vendors enable row level security;
alter table public.vendor_products enable row level security;
alter table public.vendor_inventory enable row level security;
alter table public.vendor_product_images enable row level security;
alter table public.vendor_inquiries enable row level security;
alter table public.vendor_payout_settings enable row level security;

-- Sellers: own profile only. Admins: everything.
create policy vendors_select_own on public.vendors
  for select using (user_id = auth.uid() or public.is_admin());

create policy vendors_insert_self on public.vendors
  for insert with check (user_id = auth.uid() and status = 'pending');

create policy vendors_update_own on public.vendors
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy vendors_delete_admin on public.vendors
  for delete using (public.is_admin());

-- Listings: no anonymous table access at all; the public view below is the
-- only read path for the catalogue.
create policy listings_select_own on public.vendor_products
  for select using (public.owns_listing(id) or public.is_admin());

create policy listings_insert_own on public.vendor_products
  for insert with check (
    vendor_id = public.current_vendor_id()
    and public.vendor_is_approved(vendor_id)
  );

create policy listings_update_own on public.vendor_products
  for update using (public.owns_listing(id) or public.is_admin())
  with check (public.owns_listing(id) or public.is_admin());

create policy listings_delete_own on public.vendor_products
  for delete using (public.owns_listing(id) or public.is_admin());

create policy inventory_select_own on public.vendor_inventory
  for select using (public.owns_listing(vendor_product_id) or public.is_admin());

create policy inventory_write_own on public.vendor_inventory
  for all using (public.owns_listing(vendor_product_id) or public.is_admin())
  with check (public.owns_listing(vendor_product_id) or public.is_admin());

create policy images_select_own on public.vendor_product_images
  for select using (public.owns_listing(vendor_product_id) or public.is_admin());

create policy images_write_own on public.vendor_product_images
  for all using (public.owns_listing(vendor_product_id) or public.is_admin())
  with check (public.owns_listing(vendor_product_id) or public.is_admin());

-- Inquiries: sellers see only their own rows; buyers' contact details are
-- read by the marketplace desk (admin) and are not exposed to sellers.
create policy inquiries_select_own on public.vendor_inquiries
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_inquiries.vendor_id and v.user_id = auth.uid()
    )
  );

create policy inquiries_update_own on public.vendor_inquiries
  for update using (
    public.is_admin()
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_inquiries.vendor_id and v.user_id = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_inquiries.vendor_id and v.user_id = auth.uid()
    )
  );

create policy inquiries_insert_service on public.vendor_inquiries
  for insert with check (public.is_admin());

create policy payouts_own on public.vendor_payout_settings
  for all using (
    public.is_admin()
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_payout_settings.vendor_id and v.user_id = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_payout_settings.vendor_id and v.user_id = auth.uid()
    )
  );

-- --------------------------------------------------- public read-only view

-- Deliberately excludes asking_price, seller notes and review internals.
-- Views run with the definer's rights, so anon can read approved rows through
-- this view without any policy on the base table.
create or replace view public.public_catalog
with (security_invoker = false) as
  select
    'vendor'::text as source,
    vp.id as listing_id,
    vp.slug, vp.sku, vp.name, vp.model,
    vp.short_specs, vp.description, vp.features, vp.specs,
    vp.warranty, vp.condition,
    case
      when coalesce(vi.quantity, 0) <= 0 then 'backorder'
      when coalesce(vi.quantity, 0) < coalesce(vi.low_stock_threshold, 10) then 'low_stock'
      else 'in_stock'
    end as availability,
    coalesce(vi.quantity, 0) as stock,
    null::numeric as price,
    false as featured,
    vp.submitted_at as created_at,
    b.name as brand_name, b.slug as brand_slug, b.accent as brand_accent,
    c.id as category_id, c.name as category_name, c.slug as category_slug, c.art as category_art,
    v.id as vendor_id, v.name as vendor_name, v.slug as vendor_slug,
    (select i.url from public.vendor_product_images i
      where i.vendor_product_id = vp.id order by i.sort_order, i.id limit 1) as image_url
  from public.vendor_products vp
  join public.vendors v on v.id = vp.vendor_id
  join public.brands b on b.id = vp.brand_id
  join public.categories c on c.id = vp.category_id
  left join public.vendor_inventory vi on vi.vendor_product_id = vp.id
  where vp.status = 'approved' and v.status = 'approved';

revoke all on public.vendor_products from anon;
revoke all on public.vendor_inventory from anon;
revoke all on public.vendor_product_images from anon;
revoke all on public.vendor_inquiries from anon;
revoke all on public.vendor_payout_settings from anon;

grant select on public.public_catalog to anon, authenticated;
