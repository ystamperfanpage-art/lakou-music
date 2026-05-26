
-- Weekly featured pick ("This week I'm backing")
CREATE TABLE public.weekly_backings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  snippet_id UUID NOT NULL REFERENCES public.snippets(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  backer_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, week_start)
);

CREATE INDEX idx_weekly_backings_snippet_week ON public.weekly_backings(snippet_id, week_start, created_at DESC);

ALTER TABLE public.weekly_backings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read backings"
  ON public.weekly_backings FOR SELECT
  USING (true);

CREATE POLICY "Members manage own backing"
  ON public.weekly_backings FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Set/replace this week's pick (overwrites previous pick this week)
CREATE OR REPLACE FUNCTION public.set_weekly_backing(p_snippet_id UUID, p_name TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_week DATE := (date_trunc('week', (now() AT TIME ZONE 'UTC')))::date;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;

  INSERT INTO public.weekly_backings (user_id, snippet_id, week_start, backer_name)
  VALUES (v_user, p_snippet_id, v_week, p_name)
  ON CONFLICT (user_id, week_start) DO UPDATE
    SET snippet_id = EXCLUDED.snippet_id,
        backer_name = EXCLUDED.backer_name,
        created_at = now();

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- Top 3 recent backers for a snippet this week
CREATE OR REPLACE FUNCTION public.get_snippet_backers(p_snippet_id UUID)
RETURNS TABLE (backer_name TEXT, created_at TIMESTAMPTZ)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT backer_name, created_at
  FROM public.weekly_backings
  WHERE snippet_id = p_snippet_id
    AND week_start = (date_trunc('week', (now() AT TIME ZONE 'UTC')))::date
  ORDER BY created_at DESC
  LIMIT 3;
$$;

-- All snippets the user voted for this week (for share card)
CREATE OR REPLACE FUNCTION public.get_my_weekly_picks()
RETURNS TABLE (snippet_id UUID, artist_name TEXT, track_title TEXT, genre TEXT, vote_count_for_user INT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.artist_name, s.track_title, s.genre, COUNT(v.id)::int AS vote_count_for_user
  FROM public.snippet_votes v
  JOIN public.snippets s ON s.id = v.snippet_id
  WHERE v.voter_user_id = auth.uid()
    AND v.week_start = (date_trunc('week', (now() AT TIME ZONE 'UTC')))::date
  GROUP BY s.id, s.artist_name, s.track_title, s.genre
  ORDER BY COUNT(v.id) DESC;
$$;
