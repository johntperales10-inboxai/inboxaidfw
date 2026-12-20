-- Reviews: only active subscribers can post, one review per person, and the
-- reviewer's email is stored privately (never readable by the public).
-- Run this on production only AFTER the site code that reads reviews by column name is live.

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS author_email text DEFAULT lower(auth.jwt() ->> 'email');

-- One review per email (older reviews without an email are not affected)
CREATE UNIQUE INDEX IF NOT EXISTS reviews_one_per_author ON public.reviews (author_email);

-- The public can read every column except author_email
REVOKE ALL ON public.reviews FROM anon, authenticated;
GRANT SELECT (id, first_name, rating, body, created_at) ON public.reviews TO anon, authenticated;
-- Signed-in users may only fill these three; author_email always comes from their sign-in
GRANT INSERT (first_name, rating, body) ON public.reviews TO authenticated;

DROP POLICY IF EXISTS "Anyone can post valid reviews" ON public.reviews;
DROP POLICY IF EXISTS "Anyone can post reviews" ON public.reviews;
CREATE POLICY "Subscribers can post one valid review" ON public.reviews
FOR INSERT TO authenticated
WITH CHECK (
  rating BETWEEN 1 AND 5
  AND char_length(trim(first_name)) BETWEEN 1 AND 50
  AND char_length(trim(body)) BETWEEN 1 AND 300
  AND author_email IS NOT NULL
  AND author_email = lower(auth.jwt() ->> 'email')
  AND EXISTS (SELECT 1 FROM public.purchases p WHERE lower(p.email) = author_email)
);
