create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  stripe_subscription_id text not null unique,
  stripe_customer_id text not null,
  product_id text not null,
  price_id text not null,
  status text not null default 'active',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean default false,
  environment text not null default 'sandbox',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_subscriptions_user_id on public.subscriptions(user_id);
create index idx_subscriptions_stripe_id on public.subscriptions(stripe_subscription_id);

alter table public.subscriptions enable row level security;

create policy "Users can view own subscription"
  on public.subscriptions for select
  using (auth.uid() = user_id);

create policy "Service role can manage subscriptions"
  on public.subscriptions for all
  using (auth.role() = 'service_role');

-- Sync member_plans.plan based on subscription state
create or replace function public.sync_member_plan_from_subscription()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_plan text := 'free';
  has_active boolean;
begin
  -- Look at the latest active sub for this user (any environment).
  select exists (
    select 1 from public.subscriptions
    where user_id = coalesce(new.user_id, old.user_id)
      and status in ('active', 'trialing', 'past_due')
      and (current_period_end is null or current_period_end > now())
  ) into has_active;

  if has_active then
    select case
      when price_id in ('industry_monthly') then 'industry'
      when price_id in ('pro_monthly') then 'pro'
      else 'free'
    end
    into derived_plan
    from public.subscriptions
    where user_id = coalesce(new.user_id, old.user_id)
      and status in ('active', 'trialing', 'past_due')
      and (current_period_end is null or current_period_end > now())
    order by
      case when price_id = 'industry_monthly' then 2
           when price_id = 'pro_monthly' then 1
           else 0 end desc,
      created_at desc
    limit 1;
  else
    -- No active sub. Check for canceled-but-still-in-period (grace) on Pro/Industry.
    select case
      when price_id = 'industry_monthly' then 'industry'
      when price_id = 'pro_monthly' then 'pro'
      else 'free'
    end
    into derived_plan
    from public.subscriptions
    where user_id = coalesce(new.user_id, old.user_id)
      and status = 'canceled'
      and current_period_end > now()
    order by current_period_end desc
    limit 1;

    if derived_plan is null then
      derived_plan := 'free';
    end if;
  end if;

  insert into public.member_plans (user_id, plan, updated_at)
  values (coalesce(new.user_id, old.user_id), derived_plan, now())
  on conflict (user_id) do update set plan = excluded.plan, updated_at = now();

  return coalesce(new, old);
end;
$$;

create trigger sync_member_plan_after_subscription_change
after insert or update or delete on public.subscriptions
for each row execute function public.sync_member_plan_from_subscription();