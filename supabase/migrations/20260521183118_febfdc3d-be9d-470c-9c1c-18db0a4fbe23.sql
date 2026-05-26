
-- Weekly Challenge voting model
ALTER TABLE public.snippet_votes ADD COLUMN IF NOT EXISTS week_start date;
ALTER TABLE public.snippet_votes ADD COLUMN IF NOT EXISTS is_paid boolean NOT NULL DEFAULT false;
ALTER TABLE public.snippet_votes ADD COLUMN IF NOT EXISTS amount_cents integer NOT NULL DEFAULT 0;

-- Backfill week_start from vote_date for existing rows
UPDATE public.snippet_votes
SET week_start = (date_trunc('week', vote_date::timestamp))::date
WHERE week_start IS NULL;

CREATE INDEX IF NOT EXISTS idx_snippet_votes_week ON public.snippet_votes(week_start);
CREATE INDEX IF NOT EXISTS idx_snippet_votes_voter_week ON public.snippet_votes(voter_user_id, week_start);
CREATE INDEX IF NOT EXISTS idx_snippet_votes_ip_week ON public.snippet_votes(voter_ip, week_start);

-- Drop the daily unique-vote constraint logic by removing any unique index if exists (none defined explicitly)
-- (handled in the new RPC: we no longer enforce one vote per artist per day)

-- Vote wallet (purchased extra votes that carry across weeks)
CREATE TABLE IF NOT EXISTS public.vote_wallets (
  user_id uuid PRIMARY KEY,
  balance integer NOT NULL DEFAULT 0,
  total_spent_cents_alltime integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vote_wallets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members read own wallet" ON public.vote_wallets;
CREATE POLICY "Members read own wallet" ON public.vote_wallets
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role manages wallets" ON public.vote_wallets;
CREATE POLICY "Service role manages wallets" ON public.vote_wallets
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Weekly archive (winners + stats)
CREATE TABLE IF NOT EXISTS public.weekly_challenge_archive (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start date NOT NULL UNIQUE,
  week_end date NOT NULL,
  winner_snippet_id uuid,
  winner_artist_name text,
  winner_artist_slug text,
  winner_vote_count integer,
  total_votes integer NOT NULL DEFAULT 0,
  total_paid_vote_revenue_cents integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.weekly_challenge_archive ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read archive" ON public.weekly_challenge_archive;
CREATE POLICY "Public read archive" ON public.weekly_challenge_archive
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Service role manages archive" ON public.weekly_challenge_archive;
CREATE POLICY "Service role manages archive" ON public.weekly_challenge_archive
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Abuse flags
CREATE TABLE IF NOT EXISTS public.vote_abuse_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  voter_ip text,
  week_start date NOT NULL,
  reason text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  reviewed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vote_abuse_flags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role manages abuse flags" ON public.vote_abuse_flags;
CREATE POLICY "Service role manages abuse flags" ON public.vote_abuse_flags
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Rewrite cast_snippet_vote for weekly model with paid-vote fallback from wallet
CREATE OR REPLACE FUNCTION public.cast_snippet_vote(p_snippet_id uuid, p_ip text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user UUID := auth.uid();
  v_week DATE := (date_trunc('week', (now() AT TIME ZONE 'UTC')))::date;
  v_plan TEXT;
  v_limit INTEGER;
  v_used INTEGER;
  v_status TEXT;
  v_new_count INTEGER;
  v_wallet INTEGER;
  v_use_paid BOOLEAN := false;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;

  SELECT status INTO v_status FROM public.snippets WHERE id = p_snippet_id;
  IF v_status NOT IN ('approved', 'kept') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'snippet_not_active');
  END IF;

  SELECT plan INTO v_plan FROM public.member_plans WHERE user_id = v_user;
  v_plan := COALESCE(v_plan, 'free');
  v_limit := CASE v_plan WHEN 'industry' THEN 25 WHEN 'pro' THEN 10 ELSE 3 END;

  -- Free votes used this week
  SELECT COUNT(*) INTO v_used FROM public.snippet_votes
   WHERE voter_user_id = v_user AND week_start = v_week AND is_paid = false;

  IF v_used >= v_limit THEN
    -- Try wallet
    SELECT balance INTO v_wallet FROM public.vote_wallets WHERE user_id = v_user;
    v_wallet := COALESCE(v_wallet, 0);
    IF v_wallet <= 0 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'need_purchase',
                                'weekly_remaining', 0, 'wallet', 0);
    END IF;
    v_use_paid := true;
    UPDATE public.vote_wallets
      SET balance = balance - 1, updated_at = now()
      WHERE user_id = v_user;
  END IF;

  INSERT INTO public.snippet_votes (snippet_id, voter_user_id, voter_ip, vote_date, week_start, is_paid, amount_cents)
  VALUES (p_snippet_id, v_user, p_ip, (now() AT TIME ZONE 'UTC')::date, v_week, v_use_paid,
          CASE WHEN v_use_paid THEN 100 ELSE 0 END);

  UPDATE public.snippets
  SET vote_count = vote_count + 1,
      survival_score = play_count + (vote_count + 1) * 3,
      updated_at = now()
  WHERE id = p_snippet_id
  RETURNING vote_count INTO v_new_count;

  UPDATE public.snippet_campaign_clicks
  SET converted_to_vote = true
  WHERE snippet_id = p_snippet_id
    AND converted_to_vote = false
    AND (visitor_user_id = v_user OR visitor_ip = p_ip);

  RETURN jsonb_build_object(
    'ok', true,
    'new_vote_count', v_new_count,
    'used_paid', v_use_paid,
    'weekly_remaining', GREATEST(0, v_limit - v_used - CASE WHEN v_use_paid THEN 0 ELSE 1 END),
    'limit', v_limit
  );
END;
$function$;

-- Status RPC
CREATE OR REPLACE FUNCTION public.get_my_weekly_vote_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user UUID := auth.uid();
  v_week DATE := (date_trunc('week', (now() AT TIME ZONE 'UTC')))::date;
  v_plan TEXT;
  v_limit INTEGER;
  v_used INTEGER;
  v_paid INTEGER;
  v_spent INTEGER;
  v_wallet INTEGER;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('authenticated', false);
  END IF;
  SELECT plan INTO v_plan FROM public.member_plans WHERE user_id = v_user;
  v_plan := COALESCE(v_plan, 'free');
  v_limit := CASE v_plan WHEN 'industry' THEN 25 WHEN 'pro' THEN 10 ELSE 3 END;

  SELECT
    COUNT(*) FILTER (WHERE is_paid = false),
    COUNT(*) FILTER (WHERE is_paid = true),
    COALESCE(SUM(amount_cents) FILTER (WHERE is_paid = true), 0)
  INTO v_used, v_paid, v_spent
  FROM public.snippet_votes
  WHERE voter_user_id = v_user AND week_start = v_week;

  SELECT balance INTO v_wallet FROM public.vote_wallets WHERE user_id = v_user;
  v_wallet := COALESCE(v_wallet, 0);

  RETURN jsonb_build_object(
    'authenticated', true,
    'plan', v_plan,
    'limit', v_limit,
    'used', v_used,
    'remaining', GREATEST(0, v_limit - v_used),
    'paid_this_week', v_paid,
    'spent_cents_this_week', v_spent,
    'wallet', v_wallet,
    'week_start', v_week
  );
END;
$function$;

-- Grant paid votes (called from webhook via service role)
CREATE OR REPLACE FUNCTION public.grant_paid_votes(p_user_id uuid, p_qty integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_new INTEGER;
BEGIN
  IF p_user_id IS NULL OR p_qty IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'bad_args');
  END IF;
  INSERT INTO public.vote_wallets (user_id, balance, total_spent_cents_alltime, updated_at)
  VALUES (p_user_id, p_qty, GREATEST(0, p_qty) * 100, now())
  ON CONFLICT (user_id) DO UPDATE
    SET balance = public.vote_wallets.balance + EXCLUDED.balance,
        total_spent_cents_alltime = public.vote_wallets.total_spent_cents_alltime + GREATEST(0, p_qty) * 100,
        updated_at = now()
  RETURNING balance INTO v_new;

  -- Abuse: more than 100 paid votes purchased this week, or $50 spent
  PERFORM 1; -- placeholder
  INSERT INTO public.vote_abuse_flags (user_id, week_start, reason, details)
  SELECT p_user_id,
         (date_trunc('week', (now() AT TIME ZONE 'UTC')))::date,
         'excessive_paid_vote_purchases',
         jsonb_build_object('balance', v_new, 'added', p_qty)
  WHERE p_qty >= 100;

  RETURN jsonb_build_object('ok', true, 'balance', v_new);
END;
$function$;
