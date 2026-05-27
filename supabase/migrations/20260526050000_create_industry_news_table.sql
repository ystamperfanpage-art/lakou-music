-- Industry News Table
CREATE TABLE IF NOT EXISTS public.industry_news (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  content TEXT,
  source_url TEXT,
  category TEXT,
  relevance_tags TEXT[],
  is_trending BOOLEAN DEFAULT false,
  view_count INTEGER DEFAULT 0,
  share_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_industry_news_created ON public.industry_news(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_industry_news_category ON public.industry_news(category);
CREATE INDEX IF NOT EXISTS idx_industry_news_trending ON public.industry_news(is_trending);

ALTER TABLE public.industry_news ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view industry news" ON public.industry_news;
CREATE POLICY "Anyone can view industry news"
  ON public.industry_news FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Service role manages industry news" ON public.industry_news;
CREATE POLICY "Service role manages industry news"
  ON public.industry_news FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Artist interest in industry news
CREATE TABLE IF NOT EXISTS public.artist_news_interests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  artist_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  news_id UUID NOT NULL REFERENCES public.industry_news(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ DEFAULT now(),
  read_at TIMESTAMPTZ,
  UNIQUE(artist_id, news_id)
);

CREATE INDEX IF NOT EXISTS idx_artist_news_interests_artist ON public.artist_news_interests(artist_id);
CREATE INDEX IF NOT EXISTS idx_artist_news_interests_news ON public.artist_news_interests(news_id);

ALTER TABLE public.artist_news_interests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Artists can manage their own interests" ON public.artist_news_interests;
CREATE POLICY "Artists can manage their own interests"
  ON public.artist_news_interests
  USING (artist_id = auth.uid());

DROP POLICY IF EXISTS "Service role manages interests" ON public.artist_news_interests;
CREATE POLICY "Service role manages interests"
  ON public.artist_news_interests FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
