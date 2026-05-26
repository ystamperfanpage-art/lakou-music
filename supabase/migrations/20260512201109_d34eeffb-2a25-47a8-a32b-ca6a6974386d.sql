
-- Link submissions to authenticated users + boost expiry
alter table public.submissions add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.submissions add column if not exists boosted_until timestamptz;
create index if not exists idx_submissions_user_id on public.submissions(user_id);
create index if not exists idx_submissions_boosted_until on public.submissions(boosted_until);

-- Allow members to read/update their own submission row
drop policy if exists "Members read own submission" on public.submissions;
create policy "Members read own submission"
  on public.submissions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Members update own submission" on public.submissions;
create policy "Members update own submission"
  on public.submissions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Mark job postings as draft by default; webhook will publish on payment
alter table public.job_postings add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.job_postings add column if not exists stripe_session_id text;
create index if not exists idx_job_postings_user_id on public.job_postings(user_id);

-- Public can view active (paid) job postings
drop policy if exists "Public can view active job postings" on public.job_postings;
create policy "Public can view active job postings"
  on public.job_postings for select
  to anon, authenticated
  using (status = 'active');

-- One-time purchases / entitlements
create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  stripe_session_id text unique,
  stripe_customer_id text,
  price_id text,
  amount integer,
  currency text,
  status text not null default 'paid',
  metadata jsonb default '{}'::jsonb,
  expires_at timestamptz,
  consumed boolean default false,
  environment text not null default 'sandbox',
  created_at timestamptz not null default now()
);
create index if not exists idx_purchases_user on public.purchases(user_id);
alter table public.purchases enable row level security;
drop policy if exists "Members read own purchases" on public.purchases;
create policy "Members read own purchases"
  on public.purchases for select
  to authenticated
  using (auth.uid() = user_id);
drop policy if exists "Service role manages purchases" on public.purchases;
create policy "Service role manages purchases"
  on public.purchases for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Newsletter feature queue (paid spotlights)
create table if not exists public.newsletter_features (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stripe_session_id text unique,
  status text not null default 'queued',
  created_at timestamptz not null default now()
);
alter table public.newsletter_features enable row level security;
drop policy if exists "Members read own newsletter features" on public.newsletter_features;
create policy "Members read own newsletter features"
  on public.newsletter_features for select
  to authenticated using (auth.uid() = user_id);
drop policy if exists "Service role manages newsletter features" on public.newsletter_features;
create policy "Service role manages newsletter features"
  on public.newsletter_features for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
