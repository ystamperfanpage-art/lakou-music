
-- 1. Drop all policies that depend on has_role / user_roles
DROP POLICY IF EXISTS "Admins can update advertiser inquiries" ON public.advertiser_inquiries;
DROP POLICY IF EXISTS "Admins can view advertiser inquiries" ON public.advertiser_inquiries;
DROP POLICY IF EXISTS "Admins can insert settings" ON public.app_settings;
DROP POLICY IF EXISTS "Admins can update settings" ON public.app_settings;
DROP POLICY IF EXISTS "Admins can view clicks" ON public.distro_clicks;
DROP POLICY IF EXISTS "Admins can update interview apps" ON public.interview_applications;
DROP POLICY IF EXISTS "Admins can view interview apps" ON public.interview_applications;
DROP POLICY IF EXISTS "Admins can delete jobs" ON public.job_postings;
DROP POLICY IF EXISTS "Admins can update jobs" ON public.job_postings;
DROP POLICY IF EXISTS "Admins can view jobs" ON public.job_postings;
DROP POLICY IF EXISTS "Admins can delete subscribers" ON public.newsletter_subscribers;
DROP POLICY IF EXISTS "Admins can view subscribers" ON public.newsletter_subscribers;
DROP POLICY IF EXISTS "Admins can delete submissions" ON public.submissions;
DROP POLICY IF EXISTS "Admins can update submissions" ON public.submissions;
DROP POLICY IF EXISTS "Admins can view submissions" ON public.submissions;
DROP POLICY IF EXISTS "Admins can update verification requests" ON public.verification_requests;
DROP POLICY IF EXISTS "Admins can view verification requests" ON public.verification_requests;
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;

-- 2. Drop has_role function and user_roles table + enum
DROP FUNCTION IF EXISTS public.has_role(uuid, app_role);
DROP TABLE IF EXISTS public.user_roles;
DROP TYPE IF EXISTS public.app_role;

-- 3. Job postings: also drop public SELECT side-effect (we want public listing) - keep the rest
-- (Public listing of jobs was implicitly via Anyone can post; reads were admin-only.
--  Keep reads admin-only via service role; the public jobs page can switch to a server fn later.)

-- 4. Public client access stays only for INSERT on the public-facing tables (already in place).
--    All SELECT/UPDATE/DELETE for these tables is now performed server-side with the
--    service role key (which bypasses RLS), so no admin policies are required.

-- 5. Member plans
CREATE TABLE public.member_plans (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'industry')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.member_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read own plan"
  ON public.member_plans
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- (No client INSERT/UPDATE/DELETE policies — only the service role updates plans.)

-- 6. Auto-create a plan row on signup
CREATE OR REPLACE FUNCTION public.handle_new_user_plan()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.member_plans (user_id, plan)
  VALUES (NEW.id, 'free')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_plan
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_plan();

-- 7. Backfill plans for existing users
INSERT INTO public.member_plans (user_id, plan)
SELECT id, 'free' FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- 8. updated_at trigger on member_plans
CREATE TRIGGER member_plans_updated_at
  BEFORE UPDATE ON public.member_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
