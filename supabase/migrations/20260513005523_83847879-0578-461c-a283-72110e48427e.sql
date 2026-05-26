SELECT cron.schedule(
  'discovery-weekly-newsletter',
  '0 14 * * 1',
  $$ SELECT net.http_get('https://project--088d3658-5244-4c17-bf5a-fcbe92996c6b.lovable.app/api/public/cron/discovery-weekly') $$
);