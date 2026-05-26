DO $$
DECLARE
  existing_id BIGINT;
BEGIN
  SELECT jobid INTO existing_id FROM cron.job WHERE jobname = 'weekly-challenge-reset';
  IF existing_id IS NOT NULL THEN
    PERFORM cron.unschedule(existing_id);
  END IF;
END $$;

SELECT cron.schedule(
  'weekly-challenge-reset',
  '0 0 * * 1',
  $$
  SELECT net.http_post(
    url := 'https://project--088d3658-5244-4c17-bf5a-fcbe92996c6b.lovable.app/api/public/cron/weekly-challenge-reset',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  ) as request_id;
  $$
);