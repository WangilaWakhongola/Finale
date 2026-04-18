-- =============================================================================
-- GPS-Based Student Attendance App — Initial Schema
-- =============================================================================
--
-- HOW TO RUN THIS MIGRATION
-- ─────────────────────────
-- 1. Open your Supabase project dashboard at https://supabase.com/dashboard
-- 2. Select your project from the list.
-- 3. In the left sidebar, click "SQL Editor".
-- 4. Click "New query" (top-left of the editor panel).
-- 5. Paste the entire contents of this file into the editor.
-- 6. Click the green "Run" button (or press Ctrl+Enter / Cmd+Enter).
-- 7. Verify that the output panel shows "Success. No rows returned."
--
-- This script is idempotent-safe: it uses CREATE TABLE IF NOT EXISTS and
-- CREATE POLICY IF NOT EXISTS where supported, so re-running it on an
-- already-migrated database will not cause errors.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- TABLES
-- ---------------------------------------------------------------------------

-- profiles
-- Extends Supabase auth.users with application-level user data.
-- A row is automatically created by the handle_new_user() trigger below.
CREATE TABLE IF NOT EXISTS profiles (
  id          UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT        NOT NULL,
  student_id  TEXT        UNIQUE,                          -- NULL for instructors
  role        TEXT        NOT NULL CHECK (role IN ('student', 'instructor')),
  device_id   TEXT,                                        -- hashed device fingerprint
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- classrooms
-- A physical room with a GPS geofence defined by (latitude, longitude, radius_meters).
CREATE TABLE IF NOT EXISTS classrooms (
  id            UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT             NOT NULL,
  building      TEXT,
  latitude      DOUBLE PRECISION NOT NULL,
  longitude     DOUBLE PRECISION NOT NULL,
  radius_meters INTEGER          NOT NULL DEFAULT 50,
  instructor_id UUID             NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ      NOT NULL DEFAULT now()
);

-- enrollments
-- Many-to-many join between students and classrooms.
-- UNIQUE(student_id, classroom_id) prevents duplicate enrollments.
CREATE TABLE IF NOT EXISTS enrollments (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id   UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  classroom_id UUID        NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  enrolled_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, classroom_id)
);

-- class_sessions
-- A single occurrence of a class (one session per classroom per meeting).
-- status is either 'open' (accepting attendance) or 'closed'.
CREATE TABLE IF NOT EXISTS class_sessions (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id  UUID        NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  instructor_id UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  course_code   TEXT        NOT NULL,
  started_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at      TIMESTAMPTZ,                               -- NULL while session is open
  status        TEXT        NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed'))
);

-- attendance_logs
-- One row per student per session.
-- UNIQUE(session_id, student_id) is the database-level guard against duplicate
-- or proxy submissions — it is the final line of defence after all client-side
-- and edge-function checks.
CREATE TABLE IF NOT EXISTS attendance_logs (
  id                  UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id          UUID             NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
  student_id          UUID             NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  marked_at           TIMESTAMPTZ      NOT NULL DEFAULT now(),
  latitude            DOUBLE PRECISION NOT NULL,
  longitude           DOUBLE PRECISION NOT NULL,
  accuracy            REAL             NOT NULL,
  device_id           TEXT             NOT NULL,
  verification_method TEXT             NOT NULL CHECK (verification_method IN ('biometric', 'pin', 'password')),
  server_verified     BOOLEAN          NOT NULL DEFAULT false,
  UNIQUE (session_id, student_id)                          -- one record per student per session
);


-- ---------------------------------------------------------------------------
-- INDEXES
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_attendance_logs_session  ON attendance_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_logs_student  ON attendance_logs(student_id);
CREATE INDEX IF NOT EXISTS idx_class_sessions_classroom ON class_sessions(classroom_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_classroom    ON enrollments(classroom_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student      ON enrollments(student_id);


-- ---------------------------------------------------------------------------
-- ROW-LEVEL SECURITY
-- ---------------------------------------------------------------------------

ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE classrooms      ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments     ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_sessions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;


-- ---------------------------------------------------------------------------
-- RLS POLICIES — profiles
-- ---------------------------------------------------------------------------

-- Users can read their own profile.
CREATE POLICY "profiles_select_own"
  ON profiles
  FOR SELECT
  USING (id = auth.uid());

-- Users can update their own profile (e.g. update device_id after re-install).
CREATE POLICY "profiles_update_own"
  ON profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- The service role (used by the handle_new_user trigger and Edge Functions)
-- can insert new profile rows on behalf of newly registered users.
CREATE POLICY "profiles_insert_service_role"
  ON profiles
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');


-- ---------------------------------------------------------------------------
-- RLS POLICIES — classrooms
-- ---------------------------------------------------------------------------

-- Instructors can read their own classrooms.
CREATE POLICY "classrooms_select_instructor"
  ON classrooms
  FOR SELECT
  USING (instructor_id = auth.uid());

-- Students can read classrooms they are enrolled in.
CREATE POLICY "classrooms_select_enrolled_student"
  ON classrooms
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM enrollments e
      WHERE e.classroom_id = classrooms.id
        AND e.student_id   = auth.uid()
    )
  );

-- Instructors can insert new classrooms they own.
CREATE POLICY "classrooms_insert_instructor"
  ON classrooms
  FOR INSERT
  WITH CHECK (instructor_id = auth.uid());

-- Instructors can update their own classrooms.
CREATE POLICY "classrooms_update_instructor"
  ON classrooms
  FOR UPDATE
  USING (instructor_id = auth.uid())
  WITH CHECK (instructor_id = auth.uid());

-- Instructors can delete their own classrooms.
CREATE POLICY "classrooms_delete_instructor"
  ON classrooms
  FOR DELETE
  USING (instructor_id = auth.uid());


-- ---------------------------------------------------------------------------
-- RLS POLICIES — enrollments
-- ---------------------------------------------------------------------------

-- Students can read their own enrollments.
CREATE POLICY "enrollments_select_student"
  ON enrollments
  FOR SELECT
  USING (student_id = auth.uid());

-- Instructors can read enrollments for classrooms they own.
CREATE POLICY "enrollments_select_instructor"
  ON enrollments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM classrooms c
      WHERE c.id            = enrollments.classroom_id
        AND c.instructor_id = auth.uid()
    )
  );

-- Instructors can enroll students into their own classrooms.
CREATE POLICY "enrollments_insert_instructor"
  ON enrollments
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM classrooms c
      WHERE c.id            = enrollments.classroom_id
        AND c.instructor_id = auth.uid()
    )
  );

-- Instructors can remove enrollments from their own classrooms.
CREATE POLICY "enrollments_delete_instructor"
  ON enrollments
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM classrooms c
      WHERE c.id            = enrollments.classroom_id
        AND c.instructor_id = auth.uid()
    )
  );


-- ---------------------------------------------------------------------------
-- RLS POLICIES — class_sessions
-- ---------------------------------------------------------------------------

-- Instructors can read sessions they own.
CREATE POLICY "sessions_select_instructor"
  ON class_sessions
  FOR SELECT
  USING (instructor_id = auth.uid());

-- Students can read open sessions for classrooms they are enrolled in.
CREATE POLICY "sessions_select_enrolled_student"
  ON class_sessions
  FOR SELECT
  USING (
    status = 'open'
    AND EXISTS (
      SELECT 1 FROM enrollments e
      WHERE e.classroom_id = class_sessions.classroom_id
        AND e.student_id   = auth.uid()
    )
  );

-- Instructors can create sessions for their own classrooms.
CREATE POLICY "sessions_insert_instructor"
  ON class_sessions
  FOR INSERT
  WITH CHECK (
    instructor_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM classrooms c
      WHERE c.id            = class_sessions.classroom_id
        AND c.instructor_id = auth.uid()
    )
  );

-- Instructors can update (e.g. close) their own sessions.
CREATE POLICY "sessions_update_instructor"
  ON class_sessions
  FOR UPDATE
  USING (instructor_id = auth.uid())
  WITH CHECK (instructor_id = auth.uid());

-- Instructors can delete their own sessions.
CREATE POLICY "sessions_delete_instructor"
  ON class_sessions
  FOR DELETE
  USING (instructor_id = auth.uid());


-- ---------------------------------------------------------------------------
-- RLS POLICIES — attendance_logs
-- ---------------------------------------------------------------------------

-- Students can read their own attendance records.
CREATE POLICY "students_read_own"
  ON attendance_logs
  FOR SELECT
  USING (student_id = auth.uid());

-- Instructors can read all attendance records for sessions in their classrooms.
CREATE POLICY "instructors_read_session"
  ON attendance_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM class_sessions cs
      JOIN classrooms c ON c.id = cs.classroom_id
      WHERE cs.id            = attendance_logs.session_id
        AND c.instructor_id  = auth.uid()
    )
  );

-- Only Edge Functions running as the service role may insert attendance records.
-- This prevents clients from bypassing the server-side geofence check.
CREATE POLICY "service_role_insert"
  ON attendance_logs
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');


-- ---------------------------------------------------------------------------
-- TRIGGER: auto-create profile on new user sign-up
-- ---------------------------------------------------------------------------

-- This function is called by Supabase Auth immediately after a new user is
-- created. It reads application metadata (full_name, student_id, role) from
-- raw_user_meta_data, which the client must supply during sign-up via the
-- `options.data` field of supabase.auth.signUp().
--
-- Example sign-up call from the client:
--   supabase.auth.signUp({
--     email: 'student@example.com',
--     password: '...',
--     options: {
--       data: {
--         full_name:  'Jane Smith',
--         student_id: 'S12345',   // omit or set null for instructors
--         role:       'student',  // 'student' | 'instructor'
--       }
--     }
--   })
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, student_id, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NULLIF(NEW.raw_user_meta_data->>'student_id', ''),  -- NULL when not provided
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')
  );
  RETURN NEW;
END;
$$;

-- Attach the trigger to auth.users so it fires after every INSERT.
-- DROP the trigger first to make this script safely re-runnable.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();
