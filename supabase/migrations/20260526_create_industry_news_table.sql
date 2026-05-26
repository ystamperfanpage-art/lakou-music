-- Create industry news aggregation table
CREATE TABLE IF NOT EXISTS public.industry_news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  content TEXT,
  source TEXT NOT NULL, -- e.g., 'pitchfork', 'stereogum', 'hiphopdx', 'twitter'
  source_url TEXT NOT NULL,
  image_url TEXT,
  category TEXT, -- 'kompa', 'rabok', 'afro', 'rap_kreyol', 'gospel', 'zouk', 'general'
  published_at TIMESTAMPTZ NOT NULL,
  fetched_at TIMESTAMPTZ DEFAULT NOW(),
  relevance_score FLOAT DEFAULT 0.5, -- 0.0 to 1.0, set by AI or manual
  is_featured BOOLEAN DEFAULT false,
  is_hidden BOOLEAN DEFAULT false,
  featured_at TIMESTAMPTZ,
  hidden_reason TEXT,
  view_count INT DEFAULT 0,
  click_count INT DEFAULT 0,
  shared_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for common queries
CREATE INDEX idx_industry_news_published_at ON public.industry_news(published_at DESC);
CREATE INDEX idx_industry_news_category ON public.industry_news(category);
CREATE INDEX idx_industry_news_relevance_score ON public.industry_news(relevance_score DESC);
CREATE INDEX idx_industry_news_source ON public.industry_news(source);
CREATE INDEX idx_industry_news_featured ON public.industry_news(is_featured, published_at DESC);

-- Create unique constraint on source + source_url to prevent duplicates
CREATE UNIQUE INDEX idx_industry_news_unique_source_url ON public.industry_news(source, source_url);

-- Enable RLS
ALTER TABLE public.industry_news ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Anyone can read non-hidden news, only service role can write
CREATE POLICY "industry_news_select_public"
  ON public.industry_news
  FOR SELECT
  USING (is_hidden = false);

CREATE POLICY "industry_news_insert_update_service_role"
  ON public.industry_news
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "industry_news_update_service_role"
  ON public.industry_news
  FOR UPDATE
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Create function to get trending news
CREATE OR REPLACE FUNCTION public.get_trending_news(
  p_limit INT DEFAULT 10,
  p_category TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  source TEXT,
  source_url TEXT,
  image_url TEXT,
  published_at TIMESTAMPTZ,
  relevance_score FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    n.id,
    n.title,
    n.description,
    n.source,
    n.source_url,
    n.image_url,
    n.published_at,
    n.relevance_score
  FROM public.industry_news n
  WHERE n.is_hidden = false
    AND (p_category IS NULL OR n.category = p_category)
  ORDER BY n.is_featured DESC, n.relevance_score DESC, n.published_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Create news feed interaction tracking table (optional but useful)
CREATE TABLE IF NOT EXISTS public.news_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  news_id UUID NOT NULL REFERENCES public.industry_news(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  interaction_type TEXT NOT NULL, -- 'view', 'click', 'share', 'save'
  ip_address TEXT, -- For anonymous tracking
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_news_interactions_news_id ON public.news_interactions(news_id);
CREATE INDEX idx_news_interactions_user_id ON public.news_interactions(user_id);
CREATE INDEX idx_news_interactions_created_at ON public.news_interactions(created_at DESC);

-- Enable RLS on interactions
ALTER TABLE public.news_interactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "news_interactions_insert_public"
  ON public.news_interactions
  FOR INSERT
  WITH CHECK (true); -- Anyone can insert interactions

CREATE POLICY "news_interactions_select_own"
  ON public.news_interactions
  FOR SELECT
  USING (user_id = auth.uid() OR auth.role() = 'service_role');
