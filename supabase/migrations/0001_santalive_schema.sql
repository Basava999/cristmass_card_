-- SantaLive Postgres Schema + Row Level Security + Expiry Cleanup
-- Run against Supabase Postgres before enabling production Supabase mode.

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null default '',
  referral_code text unique not null,
  referred_by text,
  referral_credits integer not null default 0,
  brand_logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.users(id) on delete set null,
  slug text unique not null,
  occasion text not null default 'christmas_wish',
  theme text not null default 'snowy-village',
  plan text not null default 'free',
  status text not null default 'published' check (status in ('draft','published','reported','removed','expired')),
  password_hash text,
  content_json jsonb not null,
  expires_at timestamptz not null,
  views_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cards_slug on public.cards(slug);
create index if not exists idx_cards_expires_at on public.cards(expires_at);
create index if not exists idx_cards_owner on public.cards(owner_id);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  card_id uuid references public.cards(id) on delete cascade,
  owner_id uuid references public.users(id) on delete set null,
  kind text not null check (kind in ('photo','video','voice','logo')),
  storage_key text not null,
  public_url text not null,
  bytes integer not null default 0,
  moderation_status text not null default 'approved',
  created_at timestamptz not null default now()
);

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  guest_name text not null,
  status text not null check (status in ('yes','maybe','no')),
  attendee_count integer not null default 1,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_rsvps_card on public.rsvps(card_id);

create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  guest_name text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_replies_card on public.replies(card_id);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  card_id uuid references public.cards(id) on delete set null,
  plan text not null,
  amount_inr integer not null,
  discount_inr integer not null default 0,
  coupon_code text,
  razorpay_order_id text unique,
  razorpay_payment_id text,
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  code text primary key,
  discount_percent integer not null check (discount_percent between 1 and 100),
  active boolean not null default true,
  max_uses integer not null default 1000,
  uses integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references public.users(id) on delete cascade,
  referee_user_id uuid not null references public.users(id) on delete cascade,
  reward_granted boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  card_id uuid references public.cards(id) on delete cascade,
  slug text not null,
  event_type text not null,
  quality_tier text,
  in_app_browser text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_card on public.analytics_events(card_id, created_at desc);

create table if not exists public.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  reason text not null,
  reporter_ip_hash text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on every table
alter table public.users enable row level security;
alter table public.cards enable row level security;
alter table public.assets enable row level security;
alter table public.rsvps enable row level security;
alter table public.replies enable row level security;
alter table public.orders enable row level security;
alter table public.coupons enable row level security;
alter table public.referrals enable row level security;
alter table public.analytics_events enable row level security;
alter table public.abuse_reports enable row level security;

-- Policies
create policy "Owners read own profile" on public.users for select using (auth.uid() = id);
create policy "Owners update own profile" on public.users for update using (auth.uid() = id);

create policy "Public reads published non-expired cards" on public.cards
  for select using (status = 'published' and expires_at > now());
create policy "Owners manage own cards" on public.cards
  for all using (auth.uid() = owner_id);

create policy "Public reads approved card assets" on public.assets
  for select using (moderation_status = 'approved');
create policy "Owners manage own assets" on public.assets
  for all using (auth.uid() = owner_id);

create policy "Anyone can RSVP to published cards" on public.rsvps
  for insert with check (true);
create policy "Owners read RSVPs on own cards" on public.rsvps
  for select using (exists (select 1 from public.cards c where c.id = card_id and c.owner_id = auth.uid()));

create policy "Anyone can reply to published cards" on public.replies
  for insert with check (true);
create policy "Public reads replies on published cards" on public.replies
  for select using (exists (select 1 from public.cards c where c.id = card_id and c.status = 'published'));

create policy "Owners read own orders" on public.orders
  for select using (auth.uid() = user_id);

-- Expiry cleanup job function (invoked via /api/cron/cleanup or pg_cron)
create or replace function public.cleanup_expired_cards()
returns integer
language plpgsql
security definer
as $$
declare
  removed_count integer;
begin
  update public.cards
  set status = 'expired'
  where status = 'published' and expires_at <= now();
  get diagnostics removed_count = row_count;
  return removed_count;
end;
$$;
