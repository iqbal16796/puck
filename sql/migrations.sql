-- Complete platform migrations for auth ownership, site metadata, and form submissions.
-- Run this once in your Supabase Dashboard -> SQL Editor -> New query -> Run.

-- 1. Extend `sites` table with ownership, display title, and payment unlock fields
ALTER TABLE sites
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS owner_email TEXT,
  ADD COLUMN IF NOT EXISTS site_title TEXT,
  ADD COLUMN IF NOT EXISTS is_paid BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS payment_id TEXT,
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS sites_user_id_idx ON sites (user_id);
CREATE INDEX IF NOT EXISTS sites_owner_email_idx ON sites (owner_email);

-- Ensure open RLS policies remain compatible with unauthenticated draft previews
-- while allowing authenticated owners to delete/manage their sites.
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read sites" ON sites;
CREATE POLICY "Public can read sites"
  ON sites FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public can insert sites" ON sites;
CREATE POLICY "Public can insert sites"
  ON sites FOR INSERT
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Public can update sites" ON sites;
CREATE POLICY "Public can update sites"
  ON sites FOR UPDATE
  USING (auth.uid() = user_id OR user_id IS NULL)
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Owners can delete sites" ON sites;
CREATE POLICY "Owners can delete sites"
  ON sites FOR DELETE
  USING (auth.uid() = user_id OR user_id IS NULL);

-- 2. Form submissions / leads captured from published sites
CREATE TABLE IF NOT EXISTS site_submissions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  site_name TEXT NOT NULL,
  block_type TEXT NOT NULL,
  email TEXT,
  name TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS site_submissions_site_name_created_at_idx
  ON site_submissions (site_name, created_at DESC);

ALTER TABLE site_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert site_submissions" ON site_submissions;
CREATE POLICY "Public can insert site_submissions"
  ON site_submissions FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Site owners can read site_submissions" ON site_submissions;
CREATE POLICY "Site owners can read site_submissions"
  ON site_submissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.site_name = site_submissions.site_name
        AND sites.user_id = auth.uid()
    )
  );

-- 3. Public storage bucket for user-uploaded site images
INSERT INTO storage.buckets (id, name, public)
VALUES ('site-images', 'site-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public can read site-images" ON storage.objects;
CREATE POLICY "Public can read site-images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'site-images');

DROP POLICY IF EXISTS "Public can upload site-images" ON storage.objects;
CREATE POLICY "Public can upload site-images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'site-images');

-- 4. Razorpay one-time per-site payments
CREATE TABLE IF NOT EXISTS site_payments (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  site_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  razorpay_order_id TEXT UNIQUE NOT NULL,
  razorpay_payment_id TEXT,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'created',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS site_payments_site_id_idx ON site_payments (site_id);
CREATE INDEX IF NOT EXISTS site_payments_order_id_idx ON site_payments (razorpay_order_id);

ALTER TABLE site_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own site_payments" ON site_payments;
CREATE POLICY "Users can read own site_payments"
  ON site_payments FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Server can insert site_payments" ON site_payments;
CREATE POLICY "Server can insert site_payments"
  ON site_payments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Server can update site_payments" ON site_payments;
CREATE POLICY "Server can update site_payments"
  ON site_payments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


