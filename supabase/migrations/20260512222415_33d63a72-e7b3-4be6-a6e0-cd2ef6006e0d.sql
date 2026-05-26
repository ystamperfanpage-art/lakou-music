
-- Drop existing events table (was static demo data, no real rows used)
DROP TABLE IF EXISTS public.events CASCADE;

-- Events: member-posted flyers
CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  event_type text NOT NULL,
  event_date timestamptz NOT NULL,
  venue text NOT NULL,
  city text NOT NULL,
  country text NOT NULL,
  description text NOT NULL,
  flyer_url text NOT NULL,
  host_name text NOT NULL,
  host_email text NOT NULL,
  external_link text,
  status text NOT NULL DEFAULT 'pending', -- pending | live | rejected
  plan_at_post text NOT NULL DEFAULT 'free',
  posting_fee_cents integer NOT NULL DEFAULT 0,
  stripe_session_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_events_status_date ON public.events(status, event_date);
CREATE INDEX idx_events_user ON public.events(user_id);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view live events"
  ON public.events FOR SELECT
  TO anon, authenticated
  USING (status = 'live');

CREATE POLICY "Members can view own events"
  ON public.events FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Members can update own pending events"
  ON public.events FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND status = 'pending')
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Members can delete own pending events"
  ON public.events FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Service role manages events"
  ON public.events FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Quotas: tracks free posts used in current week per user
CREATE TABLE public.event_post_quotas (
  user_id uuid PRIMARY KEY,
  week_start date NOT NULL,
  posts_used integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_post_quotas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read own quota"
  ON public.event_post_quotas FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Service role manages quotas"
  ON public.event_post_quotas FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Helper: most recent Monday (UTC) as date
CREATE OR REPLACE FUNCTION public.current_week_start()
RETURNS date
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT (date_trunc('week', (now() AT TIME ZONE 'UTC')))::date;
$$;

-- Storage bucket for flyers
INSERT INTO storage.buckets (id, name, public)
VALUES ('event-flyers', 'event-flyers', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read event flyers"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'event-flyers');

CREATE POLICY "Authenticated upload event flyers"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'event-flyers'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Authenticated update own event flyers"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'event-flyers'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Authenticated delete own event flyers"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'event-flyers'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Weekly reset cron (Mondays 00:00 UTC)
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.schedule(
  'weekly-event-quota-reset',
  '0 0 * * 1',
  $$
  DELETE FROM public.event_post_quotas WHERE week_start < public.current_week_start();
  SELECT net.http_post(
    url := 'https://project--088d3658-5244-4c17-bf5a-fcbe92996c6b.lovable.app/api/public/cron/weekly-event-reset',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5emVqdW12dGFzaHhleHRmbXJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg0NTA3OTcsImV4cCI6MjA5NDAyNjc5N30.XMCofe-iD281pI85o_FNmG1hgm3-eOwHTLWYWZOtRFI'
    ),
    body := '{}'::jsonb
  );
  $$
);
