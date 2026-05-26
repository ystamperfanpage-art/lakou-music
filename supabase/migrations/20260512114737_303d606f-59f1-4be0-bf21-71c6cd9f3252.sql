CREATE TABLE public.job_postings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  budget TEXT NOT NULL,
  location TEXT NOT NULL,
  urgent BOOLEAN NOT NULL DEFAULT false,
  description TEXT NOT NULL,
  poster_name TEXT NOT NULL,
  poster_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.job_postings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can post a job"
ON public.job_postings
FOR INSERT
TO anon, authenticated
WITH CHECK (true);