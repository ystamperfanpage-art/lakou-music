CREATE TABLE public.submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  profile_type TEXT NOT NULL,
  location TEXT NOT NULL,
  bio TEXT,
  tags TEXT[] DEFAULT '{}',
  email TEXT NOT NULL,
  instagram TEXT,
  plan TEXT NOT NULL DEFAULT 'free',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit" ON public.submissions
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);
