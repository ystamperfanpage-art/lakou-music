CREATE TABLE public.event_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid,
  reviewer_name text NOT NULL CHECK (char_length(trim(reviewer_name)) BETWEEN 1 AND 80),
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK (char_length(trim(comment)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_event_reviews_event ON public.event_reviews(event_id, created_at DESC);

ALTER TABLE public.event_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read event reviews"
ON public.event_reviews FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Anyone can submit event review"
ON public.event_reviews FOR INSERT
TO anon, authenticated
WITH CHECK (
  rating BETWEEN 1 AND 5
  AND char_length(trim(reviewer_name)) > 0
  AND char_length(trim(comment)) > 0
);
