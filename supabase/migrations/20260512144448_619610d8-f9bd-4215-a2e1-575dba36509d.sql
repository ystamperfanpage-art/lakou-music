-- Add available + rating to members (submissions table)
ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS available BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS rating NUMERIC(3,2);

-- Interviews (Academy content)
CREATE TABLE IF NOT EXISTS public.interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  guest TEXT NOT NULL,
  role TEXT,
  duration TEXT,
  category TEXT,
  access_level TEXT NOT NULL DEFAULT 'free',
  video_url TEXT,
  thumbnail_url TEXT,
  published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view published interviews"
  ON public.interviews FOR SELECT
  TO anon, authenticated
  USING (published = true);

-- Beats marketplace
CREATE TABLE IF NOT EXISTS public.beats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  producer TEXT NOT NULL,
  genre TEXT,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  audio_url TEXT,
  cover_url TEXT,
  owner_id UUID,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.beats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view published beats"
  ON public.beats FOR SELECT
  TO anon, authenticated
  USING (published = true);
CREATE POLICY "Owners insert own beats"
  ON public.beats FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners update own beats"
  ON public.beats FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id);
CREATE POLICY "Owners delete own beats"
  ON public.beats FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- Events
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  event_date TIMESTAMPTZ NOT NULL,
  location TEXT,
  type TEXT,
  description TEXT,
  ticket_url TEXT,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view published events"
  ON public.events FOR SELECT
  TO anon, authenticated
  USING (published = true);

-- updated_at triggers
CREATE TRIGGER trg_interviews_updated BEFORE UPDATE ON public.interviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_beats_updated BEFORE UPDATE ON public.beats
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_events_updated BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();