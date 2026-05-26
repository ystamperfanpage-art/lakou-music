
-- Enable realtime broadcasts for snippet play/vote count updates
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.snippets;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
END $$;

ALTER TABLE public.snippets REPLICA IDENTITY FULL;

-- Schedule weekly Monday "new talent" email to all members at 13:00 UTC (9am EST)
DO $$
BEGIN
  PERFORM cron.unschedule('discovery-monday-members-email');
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

SELECT cron.schedule(
  'discovery-monday-members-email',
  '0 13 * * 1',
  $cron$
  SELECT net.http_get(
    url := 'https://project--088d3658-5244-4c17-bf5a-fcbe92996c6b.lovable.app/api/public/cron/discovery-monday-members',
    headers := '{"apikey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5emVqdW12dGFzaHhleHRmbXJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg0NTA3OTcsImV4cCI6MjA5NDAyNjc5N30.XMCofe-iD281pI85o_FNmG1hgm3-eOwHTLWYWZOtRFI"}'::jsonb
  ) as request_id;
  $cron$
);
