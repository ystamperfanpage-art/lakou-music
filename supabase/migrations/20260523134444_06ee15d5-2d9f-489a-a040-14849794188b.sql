-- 1) Hide payout fields on public organizer profiles
REVOKE SELECT (payout_handle, preferred_payout_method) ON public.organizer_profiles FROM anon, authenticated;

-- Owners still need access via the "Owner can view own organizer profile" policy, but column grants
-- restrict the authenticated role globally. Re-grant select on the safe columns to authenticated and anon.
GRANT SELECT (
  id, user_id, slug, display_name, bio, instagram, website, photo_url, is_public, created_at, updated_at
) ON public.organizer_profiles TO anon, authenticated;

-- Owners need to read their own payout fields. Grant only to authenticated; RLS still restricts to owner rows.
GRANT SELECT (payout_handle, preferred_payout_method) ON public.organizer_profiles TO authenticated;

-- Drop and recreate the public policy to explicitly exclude payout columns is handled by column grants above,
-- since "Public can view public organizer profiles" runs as anon/authenticated and column SELECT is now revoked from anon.

-- 2) Lock down visitor PII columns on snippet_campaign_clicks
REVOKE SELECT (visitor_ip, visitor_user_id) ON public.snippet_campaign_clicks FROM anon, authenticated;

-- 3) Enable RLS on realtime.messages and require authentication to subscribe to any channel
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can receive realtime messages" ON realtime.messages;
CREATE POLICY "Authenticated users can receive realtime messages"
ON realtime.messages
FOR SELECT
TO authenticated
USING (true);
