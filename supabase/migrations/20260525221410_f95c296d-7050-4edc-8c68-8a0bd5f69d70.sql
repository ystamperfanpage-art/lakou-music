-- 1. Revoke payout columns on organizer_profiles from anon/authenticated
REVOKE SELECT (preferred_payout_method, payout_handle) ON public.organizer_profiles FROM anon, authenticated;

-- 2. Fix submissions INSERT policy to prevent privilege escalation
DROP POLICY IF EXISTS "Anyone can submit" ON public.submissions;
CREATE POLICY "Anyone can submit"
ON public.submissions
FOR INSERT
TO anon, authenticated
WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

-- 3. Revoke sensitive visitor columns on snippet_campaign_clicks
REVOKE SELECT (visitor_ip, visitor_user_id) ON public.snippet_campaign_clicks FROM anon, authenticated;

-- 4. Scope realtime.messages policy to the public 'snippets' topic only
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'realtime' AND tablename = 'messages'
      AND policyname = 'Authenticated users can receive realtime messages'
  ) THEN
    EXECUTE 'DROP POLICY "Authenticated users can receive realtime messages" ON realtime.messages';
  END IF;
END $$;

CREATE POLICY "Authenticated users can receive snippets realtime"
ON realtime.messages
FOR SELECT
TO authenticated
USING (realtime.topic() = 'snippets');
