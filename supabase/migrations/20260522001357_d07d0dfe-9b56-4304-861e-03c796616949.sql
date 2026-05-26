-- Allow public to view permanent (Full Champion) snippets
DROP POLICY IF EXISTS "Public can view approved or kept snippets" ON public.snippets;
CREATE POLICY "Public can view active snippets"
ON public.snippets FOR SELECT
USING (status = ANY (ARRAY['approved'::text, 'kept'::text, 'permanent'::text]));