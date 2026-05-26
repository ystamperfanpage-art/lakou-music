-- Hide host_email and stripe_session_id from anonymous reads of live events.
-- Service role and authenticated owners still see them via their own policies/grants.
REVOKE SELECT (host_email, stripe_session_id) ON public.events FROM anon;

-- Hide poster_email and stripe_session_id from anonymous reads of active job postings.
REVOKE SELECT (poster_email, stripe_session_id) ON public.job_postings FROM anon;

-- Listener IP and user ID on plays are tracking data, not for public display.
REVOKE SELECT (listener_ip, listener_user_id) ON public.snippet_plays FROM anon, authenticated;

-- Voter IP and user ID on votes are personal data; public only needs aggregate counts (stored on snippets.vote_count).
REVOKE SELECT (voter_ip, voter_user_id) ON public.snippet_votes FROM anon, authenticated;
