-- Run this SQL in your Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)
-- Creates/updates the contact_submissions table and enforces strict Row Level Security.

CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  email TEXT NOT NULL CHECK (
    char_length(trim(email)) BETWEEN 5 AND 254
    AND email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  ),
  purpose TEXT NOT NULL DEFAULT 'General Inquiry' CHECK (char_length(trim(purpose)) BETWEEN 1 AND 120),
  budget TEXT NOT NULL DEFAULT 'Not Decided' CHECK (char_length(trim(budget)) BETWEEN 1 AND 80),
  subject TEXT NOT NULL CHECK (char_length(trim(subject)) BETWEEN 1 AND 200),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 10 AND 5000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure columns exist if table was previously created without purpose/budget
ALTER TABLE public.contact_submissions
  ADD COLUMN IF NOT EXISTS purpose TEXT NOT NULL DEFAULT 'General Inquiry',
  ADD COLUMN IF NOT EXISTS budget TEXT NOT NULL DEFAULT 'Not Decided';

CREATE INDEX IF NOT EXISTS idx_contact_submissions_created_at
  ON public.contact_submissions (created_at DESC);

ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- Revoke direct access from public browser roles so submissions can only be
-- written and read securely through the authenticated backend (SUPABASE_SERVICE_ROLE_KEY).
REVOKE ALL ON TABLE public.contact_submissions FROM anon, authenticated;
GRANT ALL ON TABLE public.contact_submissions TO service_role;
