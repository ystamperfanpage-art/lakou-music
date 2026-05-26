// Shared auth gate for cron endpoints.
// Schedulers (pg_cron / Supabase Edge Cron / external) must send a server-only
// secret (`CRON_SECRET`) via the `apikey`, `x-api-key`, or `Authorization: Bearer`
// header. This secret is NEVER exposed to the client bundle.
export function requireCronAuth(request: Request): Response | null {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    return new Response('Server misconfigured: CRON_SECRET not set', { status: 500 });
  }
  const provided =
    request.headers.get('apikey') ||
    request.headers.get('x-api-key') ||
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
    '';
  if (provided.length !== expected.length || provided !== expected) {
    return new Response('Forbidden', { status: 403 });
  }
  return null;
}
