-- Academy applications
CREATE TABLE public.academy_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL,
  instagram text,
  website text,
  why text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.academy_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can apply to academy"
ON public.academy_applications
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Add missing fields
ALTER TABLE public.beats
  ADD COLUMN IF NOT EXISTS preview_url text,
  ADD COLUMN IF NOT EXISTS sales_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.interviews
  ADD COLUMN IF NOT EXISTS preview_url text,
  ADD COLUMN IF NOT EXISTS pull_quote text;
