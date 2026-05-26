
-- Discovery system tables

CREATE TABLE public.snippets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  artist_name TEXT NOT NULL,
  artist_slug TEXT NOT NULL UNIQUE,
  track_title TEXT NOT NULL,
  genre TEXT NOT NULL,
  mood_tags TEXT[] NOT NULL DEFAULT '{}',
  looking_for TEXT[] NOT NULL DEFAULT '{}',
  bio_line TEXT,
  mp3_url TEXT NOT NULL,
  mp3_path TEXT NOT NULL,
  photo_url TEXT,
  photo_path TEXT,
  location TEXT,
  play_count INTEGER NOT NULL DEFAULT 0,
  vote_count INTEGER NOT NULL DEFAULT 0,
  survival_score INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  is_top_artist BOOLEAN NOT NULL DEFAULT false,
  approved_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  last_milestone INTEGER NOT NULL DEFAULT 0,
  warning_11_sent BOOLEAN NOT NULL DEFAULT false,
  warning_13_sent BOOLEAN NOT NULL DEFAULT false,
  kept_last_check_at TIMESTAMPTZ,
  kept_warning_sent BOOLEAN NOT NULL DEFAULT false,
  terms_agreed_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_snippets_status ON public.snippets(status);
CREATE INDEX idx_snippets_expires_at ON public.snippets(expires_at);
CREATE INDEX idx_snippets_user_id ON public.snippets(user_id);
CREATE INDEX idx_snippets_survival_score ON public.snippets(survival_score DESC);

ALTER TABLE public.snippets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view approved or kept snippets"
  ON public.snippets FOR SELECT
  USING (status IN ('approved', 'kept'));

CREATE POLICY "Members read own snippet"
  ON public.snippets FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Members insert own snippet"
  ON public.snippets FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Members delete own pending snippet"
  ON public.snippets FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Service role manages snippets"
  ON public.snippets FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE TRIGGER trg_snippets_updated_at
  BEFORE UPDATE ON public.snippets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Votes
CREATE TABLE public.snippet_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  snippet_id UUID NOT NULL REFERENCES public.snippets(id) ON DELETE CASCADE,
  voter_user_id UUID NOT NULL,
  voter_ip TEXT,
  vote_date DATE NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (snippet_id, voter_user_id, vote_date)
);
CREATE INDEX idx_votes_user_date ON public.snippet_votes(voter_user_id, vote_date);
CREATE INDEX idx_votes_ip_date ON public.snippet_votes(voter_ip, vote_date);
CREATE INDEX idx_votes_snippet ON public.snippet_votes(snippet_id);

ALTER TABLE public.snippet_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read vote counts"
  ON public.snippet_votes FOR SELECT USING (true);

CREATE POLICY "Service role manages votes"
  ON public.snippet_votes FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Plays
CREATE TABLE public.snippet_plays (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  snippet_id UUID NOT NULL REFERENCES public.snippets(id) ON DELETE CASCADE,
  listener_user_id UUID,
  listener_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_plays_snippet ON public.snippet_plays(snippet_id);

ALTER TABLE public.snippet_plays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read plays"
  ON public.snippet_plays FOR SELECT USING (true);

CREATE POLICY "Service role manages plays"
  ON public.snippet_plays FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Campaign link clicks
CREATE TABLE public.snippet_campaign_clicks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  snippet_id UUID NOT NULL REFERENCES public.snippets(id) ON DELETE CASCADE,
  visitor_ip TEXT,
  visitor_user_id UUID,
  converted_to_vote BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_campaign_snippet ON public.snippet_campaign_clicks(snippet_id);

ALTER TABLE public.snippet_campaign_clicks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can record campaign click"
  ON public.snippet_campaign_clicks FOR INSERT WITH CHECK (true);

CREATE POLICY "Service role manages campaign clicks"
  ON public.snippet_campaign_clicks FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Archive
CREATE TABLE public.snippets_archive (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  original_snippet_id UUID,
  user_id UUID,
  artist_name TEXT,
  track_title TEXT,
  genre TEXT,
  total_plays INTEGER,
  total_votes INTEGER,
  survival_score INTEGER,
  approved_at TIMESTAMPTZ,
  expired_at TIMESTAMPTZ,
  looking_for TEXT[],
  location TEXT,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.snippets_archive ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages archive"
  ON public.snippets_archive FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Reports
CREATE TABLE public.snippet_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  snippet_id UUID NOT NULL REFERENCES public.snippets(id) ON DELETE CASCADE,
  reporter_user_id UUID,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.snippet_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can report"
  ON public.snippet_reports FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = reporter_user_id);
CREATE POLICY "Service role manages reports"
  ON public.snippet_reports FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Discovery settings (singleton)
CREATE TABLE public.discovery_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  top_percent_threshold INTEGER NOT NULL DEFAULT 20,
  min_plays INTEGER NOT NULL DEFAULT 50,
  min_votes INTEGER NOT NULL DEFAULT 20,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT singleton CHECK (id = 1)
);
INSERT INTO public.discovery_settings (id) VALUES (1) ON CONFLICT DO NOTHING;

ALTER TABLE public.discovery_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read discovery settings"
  ON public.discovery_settings FOR SELECT USING (true);
CREATE POLICY "Service role manages discovery settings"
  ON public.discovery_settings FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Recalc function
CREATE OR REPLACE FUNCTION public.recalc_snippet_score(p_snippet_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.snippets
  SET survival_score = play_count * 1 + vote_count * 3,
      updated_at = now()
  WHERE id = p_snippet_id;
END;
$$;

-- Cast vote function (enforces all rules)
CREATE OR REPLACE FUNCTION public.cast_snippet_vote(p_snippet_id UUID, p_ip TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_today DATE := (now() AT TIME ZONE 'UTC')::date;
  v_plan TEXT;
  v_limit INTEGER;
  v_used INTEGER;
  v_ip_count INTEGER;
  v_status TEXT;
  v_new_count INTEGER;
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

  SELECT COUNT(*) INTO v_used FROM public.snippet_votes
   WHERE voter_user_id = v_user AND vote_date = v_today;

  IF v_used >= v_limit THEN
    RETURN jsonb_build_object('ok', false, 'error', 'daily_limit_reached', 'remaining', 0);
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.snippet_votes
    WHERE snippet_id = p_snippet_id AND voter_user_id = v_user AND vote_date = v_today
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_voted_today', 'remaining', v_limit - v_used);
  END IF;

  IF p_ip IS NOT NULL THEN
    SELECT COUNT(*) INTO v_ip_count FROM public.snippet_votes
     WHERE voter_ip = p_ip AND vote_date = v_today;
  END IF;

  INSERT INTO public.snippet_votes (snippet_id, voter_user_id, voter_ip, vote_date)
  VALUES (p_snippet_id, v_user, p_ip, v_today);

  UPDATE public.snippets
  SET vote_count = vote_count + 1,
      survival_score = play_count + (vote_count + 1) * 3,
      updated_at = now()
  WHERE id = p_snippet_id
  RETURNING vote_count INTO v_new_count;

  -- Mark conversion on most recent campaign click for this user/IP if any
  UPDATE public.snippet_campaign_clicks
  SET converted_to_vote = true
  WHERE snippet_id = p_snippet_id
    AND converted_to_vote = false
    AND (visitor_user_id = v_user OR visitor_ip = p_ip);

  RETURN jsonb_build_object(
    'ok', true,
    'new_vote_count', v_new_count,
    'remaining', v_limit - v_used - 1,
    'limit', v_limit
  );
END;
$$;

-- Record play (rate-limited at one play per user/IP per snippet per hour)
CREATE OR REPLACE FUNCTION public.record_snippet_play(p_snippet_id UUID, p_ip TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_recent BOOLEAN;
  v_new_count INTEGER;
  v_status TEXT;
BEGIN
  SELECT status INTO v_status FROM public.snippets WHERE id = p_snippet_id;
  IF v_status NOT IN ('approved', 'kept') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'snippet_not_active');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.snippet_plays
    WHERE snippet_id = p_snippet_id
      AND created_at > now() - INTERVAL '1 hour'
      AND ((v_user IS NOT NULL AND listener_user_id = v_user)
           OR (p_ip IS NOT NULL AND listener_ip = p_ip))
  ) INTO v_recent;

  IF v_recent THEN
    SELECT play_count INTO v_new_count FROM public.snippets WHERE id = p_snippet_id;
    RETURN jsonb_build_object('ok', true, 'counted', false, 'play_count', v_new_count);
  END IF;

  INSERT INTO public.snippet_plays (snippet_id, listener_user_id, listener_ip)
  VALUES (p_snippet_id, v_user, p_ip);

  UPDATE public.snippets
  SET play_count = play_count + 1,
      survival_score = (play_count + 1) + vote_count * 3,
      updated_at = now()
  WHERE id = p_snippet_id
  RETURNING play_count INTO v_new_count;

  RETURN jsonb_build_object('ok', true, 'counted', true, 'play_count', v_new_count);
END;
$$;

GRANT EXECUTE ON FUNCTION public.cast_snippet_vote(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_snippet_play(UUID, TEXT) TO anon, authenticated;

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('snippet-audio', 'snippet-audio', true)
  ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('snippet-photos', 'snippet-photos', true)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read snippet audio"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'snippet-audio');

CREATE POLICY "Authenticated upload snippet audio"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'snippet-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owners delete own snippet audio"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'snippet-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Public read snippet photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'snippet-photos');

CREATE POLICY "Authenticated upload snippet photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'snippet-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owners delete own snippet photos"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'snippet-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
