-- Organizer public profile for hosts who regularly run events
CREATE TABLE public.organizer_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  display_name text NOT NULL,
  bio text,
  photo_url text,
  website text,
  instagram text,
  is_public boolean NOT NULL DEFAULT false,
  preferred_payout_method text,
  payout_handle text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX organizer_profiles_slug_idx ON public.organizer_profiles (slug);
CREATE INDEX organizer_profiles_user_id_idx ON public.organizer_profiles (user_id);

ALTER TABLE public.organizer_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view public organizer profiles"
ON public.organizer_profiles FOR SELECT
TO anon, authenticated
USING (is_public = true);

CREATE POLICY "Owner can view own organizer profile"
ON public.organizer_profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Owner can insert own organizer profile"
ON public.organizer_profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner can update own organizer profile"
ON public.organizer_profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role manages organizer profiles"
ON public.organizer_profiles FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

CREATE TRIGGER organizer_profiles_set_updated_at
BEFORE UPDATE ON public.organizer_profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();