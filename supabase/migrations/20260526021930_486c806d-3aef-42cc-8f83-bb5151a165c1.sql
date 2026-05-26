-- 1. events: revoke host_email / contact_email from public roles
REVOKE SELECT (host_email, contact_email) ON public.events FROM anon, authenticated;

-- 2. job_postings: revoke poster_email from public roles
REVOKE SELECT (poster_email) ON public.job_postings FROM anon, authenticated;

-- 3. poll_votes: revoke user_id from public roles (option_index stays readable for tallying)
REVOKE SELECT (user_id) ON public.poll_votes FROM anon, authenticated;

-- 4. snippet_votes: revoke voter_user_id, amount_cents, is_paid from public roles
REVOKE SELECT (voter_user_id, amount_cents, is_paid) ON public.snippet_votes FROM anon, authenticated;