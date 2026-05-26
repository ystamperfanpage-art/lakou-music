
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
  -- Active Pro/Industry subscription?
  select exists (
    select 1 from public.subscriptions
    where user_id = coalesce(new.user_id, old.user_id)
      and price_id in ('pro_monthly', 'industry_monthly')
      and status in ('active', 'trialing', 'past_due')
      and (current_period_end is null or current_period_end > now())
  ) into has_active;

  if has_active then
    select case
      when price_id = 'industry_monthly' then 'industry'
      when price_id = 'pro_monthly' then 'pro'
      else 'free'
    end
    into derived_plan
    from public.subscriptions
    where user_id = coalesce(new.user_id, old.user_id)
      and price_id in ('pro_monthly', 'industry_monthly')
      and status in ('active', 'trialing', 'past_due')
      and (current_period_end is null or current_period_end > now())
    order by
      case when price_id = 'industry_monthly' then 2
           when price_id = 'pro_monthly' then 1
           else 0 end desc,
      created_at desc
    limit 1;
  else
    select case
      when price_id = 'industry_monthly' then 'industry'
      when price_id = 'pro_monthly' then 'pro'
      else 'free'
    end
    into derived_plan
    from public.subscriptions
    where user_id = coalesce(new.user_id, old.user_id)
      and price_id in ('pro_monthly', 'industry_monthly')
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
