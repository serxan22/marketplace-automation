create extension if not exists "pgcrypto";

create table if not exists public.product_analyzer_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_url text,
  source_name text,
  title text,
  category text,
  purchase_cost numeric not null default 0 check (purchase_cost >= 0),
  shipping_to_me numeric not null default 0 check (shipping_to_me >= 0),
  shipping_to_buyer numeric not null default 0 check (shipping_to_buyer >= 0),
  ebay_price numeric not null default 0 check (ebay_price >= 0),
  ebay_fee_percent numeric not null default 13.25 check (ebay_fee_percent >= 0 and ebay_fee_percent <= 100),
  payment_fee_percent numeric not null default 3 check (payment_fee_percent >= 0 and payment_fee_percent <= 100),
  promoted_listing_percent numeric not null default 2 check (promoted_listing_percent >= 0 and promoted_listing_percent <= 100),
  other_costs numeric not null default 0 check (other_costs >= 0),
  quantity integer not null default 1 check (quantity >= 1),
  total_cost numeric not null default 0,
  total_fees numeric not null default 0,
  net_profit numeric not null default 0,
  profit_margin numeric not null default 0,
  roi numeric not null default 0,
  recommended_price numeric not null default 0,
  break_even_price numeric not null default 0,
  minimum_price numeric not null default 0,
  competitive_price numeric not null default 0,
  premium_price numeric not null default 0,
  demand_level text check (demand_level in ('low', 'medium', 'high')),
  competition_level text check (competition_level in ('low', 'medium', 'high')),
  risk_level text check (risk_level in ('low', 'medium', 'high')),
  ai_recommendation text check (ai_recommendation in ('strong_buy', 'consider', 'avoid')),
  ai_summary text,
  suggested_title text,
  suggested_description text,
  keywords jsonb not null default '[]'::jsonb,
  advantages jsonb not null default '[]'::jsonb,
  risks jsonb not null default '[]'::jsonb,
  status text not null default 'researching' check (status in ('researching', 'listed', 'sold', 'rejected')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_competitor_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.product_analyzer_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  marketplace text not null,
  competitor_url text,
  price numeric not null default 0 check (price >= 0),
  shipping_price numeric not null default 0 check (shipping_price >= 0),
  condition text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists product_analyzer_items_user_id_idx
  on public.product_analyzer_items(user_id);

create index if not exists product_analyzer_items_status_idx
  on public.product_analyzer_items(user_id, status);

create index if not exists product_analyzer_items_created_at_idx
  on public.product_analyzer_items(user_id, created_at desc);

create index if not exists product_competitor_prices_product_id_idx
  on public.product_competitor_prices(product_id);

create index if not exists product_competitor_prices_user_id_idx
  on public.product_competitor_prices(user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_product_analyzer_items_updated_at on public.product_analyzer_items;
create trigger set_product_analyzer_items_updated_at
before update on public.product_analyzer_items
for each row
execute function public.set_updated_at();

alter table public.product_analyzer_items enable row level security;
alter table public.product_competitor_prices enable row level security;

drop policy if exists "select own product analyzer items" on public.product_analyzer_items;
create policy "select own product analyzer items"
on public.product_analyzer_items
for select
using (auth.uid() = user_id);

drop policy if exists "insert own product analyzer items" on public.product_analyzer_items;
create policy "insert own product analyzer items"
on public.product_analyzer_items
for insert
with check (auth.uid() = user_id);

drop policy if exists "update own product analyzer items" on public.product_analyzer_items;
create policy "update own product analyzer items"
on public.product_analyzer_items
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "delete own product analyzer items" on public.product_analyzer_items;
create policy "delete own product analyzer items"
on public.product_analyzer_items
for delete
using (auth.uid() = user_id);

drop policy if exists "select own competitor prices" on public.product_competitor_prices;
create policy "select own competitor prices"
on public.product_competitor_prices
for select
using (auth.uid() = user_id);

drop policy if exists "insert own competitor prices" on public.product_competitor_prices;
create policy "insert own competitor prices"
on public.product_competitor_prices
for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.product_analyzer_items item
    where item.id = product_id
      and item.user_id = auth.uid()
  )
);

drop policy if exists "update own competitor prices" on public.product_competitor_prices;
create policy "update own competitor prices"
on public.product_competitor_prices
for update
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.product_analyzer_items item
    where item.id = product_id
      and item.user_id = auth.uid()
  )
);

drop policy if exists "delete own competitor prices" on public.product_competitor_prices;
create policy "delete own competitor prices"
on public.product_competitor_prices
for delete
using (auth.uid() = user_id);
