-- Helper function to check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(user_id UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if user is in the specified role
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = $1 AND user_roles.role = $2
  );
EXCEPTION WHEN OTHERS THEN
  -- If user_roles table does not exist or other error, default to false for safety
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql STABLE;

-- Main engagement insights table (AI-generated summaries)
CREATE TABLE IF NOT EXISTS public.engagement_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  snippet_id UUID NOT NULL REFERENCES public.snippets(id) ON DELETE CASCADE,
  artist_id UUID NOT NULL,
  summary TEXT NOT NULL,
  key_themes TEXT[] DEFAULT '{}',
  sentiment_score NUMERIC(3,2) CHECK (sentiment_score >= -1 AND sentiment_score <= 1),
  engagement_level TEXT DEFAULT 'medium' CHECK (engagement_level IN ('low', 'medium', 'high')),
  total_engagements INTEGER DEFAULT 0,
  total_plays INTEGER DEFAULT 0,
  total_votes INTEGER DEFAULT 0,
  unique_voters INTEGER DEFAULT 0,
  moderation_status TEXT DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'hidden')),
  moderation_notes TEXT,
  moderated_by UUID REFERENCES auth.users(id),
  moderated_at TIMESTAMPTZ,
  ai_model TEXT DEFAULT 'gpt-4',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_engagement_insights_snippet ON public.engagement_insights(snippet_id);
CREATE INDEX IF NOT EXISTS idx_engagement_insights_artist ON public.engagement_insights(artist_id);
CREATE INDEX IF NOT EXISTS idx_engagement_insights_status ON public.engagement_insights(moderation_status);
CREATE INDEX IF NOT EXISTS idx_engagement_insights_created ON public.engagement_insights(created_at DESC);

ALTER TABLE public.engagement_insights ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Artists can view their own insights" ON public.engagement_insights;
CREATE POLICY "Artists can view their own insights"
  ON public.engagement_insights FOR SELECT
  TO authenticated
  USING (artist_id = auth.uid());

DROP POLICY IF EXISTS "Admins can view all insights" ON public.engagement_insights;
CREATE POLICY "Admins can view all insights"
  ON public.engagement_insights FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Service role manages insights" ON public.engagement_insights;
CREATE POLICY "Service role manages insights"
  ON public.engagement_insights FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Fan engagement reactions/feedback table
CREATE TABLE IF NOT EXISTS public.engagement_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  snippet_id UUID NOT NULL REFERENCES public.snippets(id) ON DELETE CASCADE,
  user_id UUID,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('loved', 'liked', 'interesting', 'collaborative_interest', 'skillful')),
  context TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_engagement_reactions_snippet ON public.engagement_reactions(snippet_id);
CREATE INDEX IF NOT EXISTS idx_engagement_reactions_type ON public.engagement_reactions(reaction_type);
CREATE INDEX IF NOT EXISTS idx_engagement_reactions_created ON public.engagement_reactions(created_at DESC);

ALTER TABLE public.engagement_reactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can add reactions" ON public.engagement_reactions;
CREATE POLICY "Anyone can add reactions"
  ON public.engagement_reactions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can view reactions" ON public.engagement_reactions;
CREATE POLICY "Anyone can view reactions"
  ON public.engagement_reactions FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Service role manages reactions" ON public.engagement_reactions;
CREATE POLICY "Service role manages reactions"
  ON public.engagement_reactions FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Content moderation audit log
CREATE TABLE IF NOT EXISTS public.moderation_audits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  insight_id UUID NOT NULL REFERENCES public.engagement_insights(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('approved', 'rejected', 'hidden', 'unhidden', 'auto_flagged')),
  reason TEXT,
  flagged_content TEXT,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderation_audits_insight ON public.moderation_audits(insight_id);
CREATE INDEX IF NOT EXISTS idx_moderation_audits_reviewed_by ON public.moderation_audits(reviewed_by);
CREATE INDEX IF NOT EXISTS idx_moderation_audits_action ON public.moderation_audits(action);
CREATE INDEX IF NOT EXISTS idx_moderation_audits_created ON public.moderation_audits(reviewed_at DESC);

ALTER TABLE public.moderation_audits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view audit logs" ON public.moderation_audits;
CREATE POLICY "Admins can view audit logs"
  ON public.moderation_audits FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Service role manages audits" ON public.moderation_audits;
CREATE POLICY "Service role manages audits"
  ON public.moderation_audits FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Cache for engagement summaries (to avoid repeated API calls)
CREATE TABLE IF NOT EXISTS public.engagement_cache (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  snippet_id UUID NOT NULL UNIQUE REFERENCES public.snippets(id) ON DELETE CASCADE,
  cached_data JSONB NOT NULL,
  cache_expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_engagement_cache_expires ON public.engagement_cache(cache_expires_at);

ALTER TABLE public.engagement_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role manages cache" ON public.engagement_cache;
CREATE POLICY "Service role manages cache"
  ON public.engagement_cache FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Update trigger for engagement_insights
CREATE OR REPLACE FUNCTION public.set_updated_at_insights()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS engagement_insights_set_updated_at ON public.engagement_insights;
CREATE TRIGGER engagement_insights_set_updated_at
BEFORE UPDATE ON public.engagement_insights
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at_insights();
