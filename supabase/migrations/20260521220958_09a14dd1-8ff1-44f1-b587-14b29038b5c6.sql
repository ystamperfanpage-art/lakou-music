-- =========================================================================
-- 1. Extend snippets table
-- =========================================================================
ALTER TABLE public.snippets
  ADD COLUMN IF NOT EXISTS consecutive_days_in_top3 INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS consecutive_days_outside_top3 INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS peaked_top3 BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_ranked_at TIMESTAMPTZ;

-- =========================================================================
-- 2. Extend member_plans table
-- =========================================================================
ALTER TABLE public.member_plans
  ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS profile_boosted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS profile_boost_expiry TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS free_industry_expiry TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS previous_plan TEXT;

-- Allow public to read badge fields needed for SnippetCard / MemberCard
DROP POLICY IF EXISTS "Public read badges on member_plans" ON public.member_plans;
CREATE POLICY "Public read badges on member_plans"
  ON public.member_plans
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- =========================================================================
-- 3. daily_rankings
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.daily_rankings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snippet_id UUID NOT NULL,
  user_id UUID NOT NULL,
  artist_name TEXT NOT NULL,
  date DATE NOT NULL,
  rank_position INTEGER NOT NULL,
  plays_today INTEGER NOT NULL DEFAULT 0,
  votes_today INTEGER NOT NULL DEFAULT 0,
  total_plays INTEGER NOT NULL DEFAULT 0,
  total_votes INTEGER NOT NULL DEFAULT 0,
  survival_score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (snippet_id, date)
);

CREATE INDEX IF NOT EXISTS idx_daily_rankings_date ON public.daily_rankings(date);
CREATE INDEX IF NOT EXISTS idx_daily_rankings_snippet ON public.daily_rankings(snippet_id);

ALTER TABLE public.daily_rankings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read daily rankings"
  ON public.daily_rankings FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Service role manages daily rankings"
  ON public.daily_rankings FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- =========================================================================
-- 4. champions (Hall of Fame)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.champions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  snippet_id UUID,
  artist_name TEXT NOT NULL,
  artist_slug TEXT,
  genre TEXT,
  city TEXT,
  photo_url TEXT,
  snippet_mp3_url TEXT,
  total_plays INTEGER NOT NULL DEFAULT 0,
  total_votes INTEGER NOT NULL DEFAULT 0,
  survival_score INTEGER NOT NULL DEFAULT 0,
  days_survived INTEGER NOT NULL DEFAULT 0,
  milestone TEXT NOT NULL CHECK (milestone IN ('14_day', 'full_champion')),
  achieved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (snippet_id, milestone)
);

CREATE INDEX IF NOT EXISTS idx_champions_milestone ON public.champions(milestone);
CREATE INDEX IF NOT EXISTS idx_champions_achieved_at ON public.champions(achieved_at DESC);

ALTER TABLE public.champions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read champions"
  ON public.champions FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Service role manages champions"
  ON public.champions FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- =========================================================================
-- 5. featured_artists (homepage rotation)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.featured_artists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  snippet_id UUID,
  artist_name TEXT NOT NULL,
  genre TEXT,
  city TEXT,
  photo_url TEXT,
  snippet_mp3_url TEXT,
  artist_slug TEXT,
  badge_label TEXT NOT NULL DEFAULT 'LAKOU MUSIC FULL CHAMPION',
  start_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  end_date TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_featured_end_date ON public.featured_artists(end_date);

ALTER TABLE public.featured_artists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read featured artists"
  ON public.featured_artists FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Service role manages featured artists"
  ON public.featured_artists FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- =========================================================================
-- 6. academy_interview_requests
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.academy_interview_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'full_champion',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','scheduled','done','declined')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.academy_interview_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read own interview requests"
  ON public.academy_interview_requests FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Members create own interview request"
  ON public.academy_interview_requests FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role manages interview requests"
  ON public.academy_interview_requests FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- =========================================================================
-- 7. prize_delivery_log
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.prize_delivery_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  snippet_id UUID,
  milestone TEXT NOT NULL,
  prize TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ok','failed')),
  error TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prize_log_created ON public.prize_delivery_log(created_at DESC);

ALTER TABLE public.prize_delivery_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role manages prize log"
  ON public.prize_delivery_log FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- =========================================================================
-- 8. newsletter_queue
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.newsletter_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  scheduled_for TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.newsletter_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role manages newsletter queue"
  ON public.newsletter_queue FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- =========================================================================
-- 9. email_send_log (transactional email throttle)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.email_send_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email TEXT,
  template_name TEXT NOT NULL,
  recipient_user_id UUID,
  subject TEXT,
  status TEXT NOT NULL DEFAULT 'sent',
  error_message TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_log_template_user
  ON public.email_send_log(template_name, recipient_user_id);
CREATE INDEX IF NOT EXISTS idx_email_log_created ON public.email_send_log(created_at DESC);

ALTER TABLE public.email_send_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role manages email log"
  ON public.email_send_log FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- =========================================================================
-- 10. Helper RPC: get_active_featured_artist (used by homepage)
-- =========================================================================
CREATE OR REPLACE FUNCTION public.get_active_featured_artist()
RETURNS TABLE (
  user_id UUID,
  snippet_id UUID,
  artist_name TEXT,
  genre TEXT,
  city TEXT,
  photo_url TEXT,
  snippet_mp3_url TEXT,
  artist_slug TEXT,
  badge_label TEXT,
  end_date TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT user_id, snippet_id, artist_name, genre, city, photo_url,
         snippet_mp3_url, artist_slug, badge_label, end_date
  FROM public.featured_artists
  WHERE end_date > now()
  ORDER BY start_date DESC
  LIMIT 1;
$$;

-- =========================================================================
-- 11. Helper RPC: claim_academy_interview
-- =========================================================================
CREATE OR REPLACE FUNCTION public.claim_academy_interview(p_name TEXT, p_email TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;

  -- Only Full Champions can claim
  IF NOT EXISTS (
    SELECT 1 FROM public.champions
    WHERE user_id = v_user AND milestone = 'full_champion'
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_a_champion');
  END IF;

  INSERT INTO public.academy_interview_requests (user_id, name, email)
  VALUES (v_user, p_name, p_email);

  RETURN jsonb_build_object('ok', true);
END;
$$;