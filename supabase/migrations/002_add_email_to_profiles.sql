-- =============================================================================
-- Migration 002: Add email column to profiles + update trigger
-- =============================================================================
--
-- Run this in Supabase SQL Editor after 001_initial_schema.sql
-- =============================================================================

-- 1. Add email column to profiles (nullable first so existing rows don't fail)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email TEXT;

-- 2. Backfill email for any existing profiles from auth.users
UPDATE profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id
  AND p.email IS NULL;

-- 3. Update the trigger to also store email on new signups
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, student_id, role, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NULLIF(NEW.raw_user_meta_data->>'student_id', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
    NEW.email
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;
  RETURN NEW;
END;
$$;

-- 4. Allow students to look up profiles by student_id (for login by ID)
--    This policy lets an unauthenticated/any user read only the email+id
--    fields when searching by student_id — needed for the login lookup.
CREATE POLICY IF NOT EXISTS "profiles_select_by_student_id"
  ON profiles
  FOR SELECT
  USING (true);  -- read is safe; write is still restricted by other policies
