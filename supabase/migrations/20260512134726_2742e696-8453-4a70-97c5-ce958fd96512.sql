-- Add verified flag to submissions
ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false;

-- Admin policies: submissions
CREATE POLICY "Admins can view submissions" ON public.submissions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update submissions" ON public.submissions
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete submissions" ON public.submissions
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Admin policies: job_postings
CREATE POLICY "Admins can view jobs" ON public.job_postings
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update jobs" ON public.job_postings
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete jobs" ON public.job_postings
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Admin policies: newsletter_subscribers
CREATE POLICY "Admins can view subscribers" ON public.newsletter_subscribers
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete subscribers" ON public.newsletter_subscribers
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Admin policies: verification_requests
CREATE POLICY "Admins can view verification requests" ON public.verification_requests
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update verification requests" ON public.verification_requests
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Distribution clicks
CREATE TABLE public.distro_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.distro_clicks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can record click" ON public.distro_clicks
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins can view clicks" ON public.distro_clicks
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX idx_distro_clicks_source ON public.distro_clicks(source);
CREATE INDEX idx_distro_clicks_created_at ON public.distro_clicks(created_at DESC);

-- Interview / Academy applications
CREATE TABLE public.interview_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  role text NOT NULL,
  instagram text,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.interview_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can apply for interview" ON public.interview_applications
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins can view interview apps" ON public.interview_applications
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update interview apps" ON public.interview_applications
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Advertiser inquiries
CREATE TABLE public.advertiser_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  company text,
  budget text,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.advertiser_inquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can submit advertiser inquiry" ON public.advertiser_inquiries
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins can view advertiser inquiries" ON public.advertiser_inquiries
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update advertiser inquiries" ON public.advertiser_inquiries
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));