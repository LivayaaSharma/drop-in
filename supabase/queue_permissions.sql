
-- Task 4.7: Student and staff queue permissions.
-- Run after schema.sql and rls.sql.
--
-- Students may join open sessions, edit their waiting
-- questions, and leave while waiting.
--
-- Staff may manage queues for sessions they host.
-- Only one active queue entry is allowed per student.


-- ============================================================
-- 1. VALIDATE QUEUE UPDATES
-- ============================================================

CREATE OR REPLACE FUNCTION public.validate_queue_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_role text;
  v_is_session_host boolean;
BEGIN
  -- Look up the user's application role.
  SELECT p.role
  INTO v_profile_role
  FROM public.profiles p
  WHERE p.id = auth.uid();

  -- Check whether the user hosts this session.
  SELECT EXISTS (
    SELECT 1
    FROM public.office_hours o
    WHERE o.id = OLD.office_hours_id
      AND o.host_id = auth.uid()
  )
  INTO v_is_session_host;

  -- Ownership and join time cannot change.
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.office_hours_id IS DISTINCT FROM OLD.office_hours_id
     OR NEW.student_id IS DISTINCT FROM OLD.student_id
     OR NEW.joined_at IS DISTINCT FROM OLD.joined_at
  THEN
    RAISE EXCEPTION
      'Cannot change queue entry ownership or join time.';
  END IF;

  -- ==========================================================
  -- STAFF PERMISSIONS
  -- ==========================================================

  IF v_profile_role = 'staff'
     AND v_is_session_host
  THEN

    -- Staff cannot edit student questions or topics.
    IF NEW.question IS DISTINCT FROM OLD.question
       OR NEW.topic IS DISTINCT FROM OLD.topic
    THEN
      RAISE EXCEPTION
        'Staff cannot edit student questions.';
    END IF;

    -- Validate staff status transitions.
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF NOT (
        (
          OLD.status = 'waiting'
          AND NEW.status IN ('helping', 'not_present')
        )
        OR
        (
          OLD.status = 'helping'
          AND NEW.status IN ('done', 'not_present')
        )
      ) THEN
        RAISE EXCEPTION
          'Invalid staff status transition.';
      END IF;
    END IF;

    -- Only waiting, ungrouped entries can receive groups.
    -- The application uses group_tutor_students().
    IF NEW.group_id IS DISTINCT FROM OLD.group_id THEN
      IF NOT (
        OLD.status = 'waiting'
        AND NEW.status = 'waiting'
        AND OLD.group_id IS NULL
        AND NEW.group_id IS NOT NULL
      ) THEN
        RAISE EXCEPTION
          'Invalid group assignment.';
      END IF;
    END IF;

    -- Require a timestamp when helping begins.
    IF OLD.status = 'waiting'
       AND NEW.status = 'helping'
       AND NEW.helped_at IS NULL
    THEN
      RAISE EXCEPTION
        'Helping requires a start timestamp.';
    END IF;

    -- Require a timestamp when helping finishes.
    IF OLD.status = 'helping'
       AND NEW.status = 'done'
       AND NEW.finished_at IS NULL
    THEN
      RAISE EXCEPTION
        'Done requires a finish timestamp.';
    END IF;

    -- helped_at may change only when help begins.
    IF NEW.helped_at IS DISTINCT FROM OLD.helped_at
       AND NOT (
         OLD.status = 'waiting'
         AND NEW.status = 'helping'
         AND OLD.helped_at IS NULL
         AND NEW.helped_at IS NOT NULL
       )
    THEN
      RAISE EXCEPTION
        'Invalid helped_at update.';
    END IF;

    -- finished_at may change only when help finishes.
    IF NEW.finished_at IS DISTINCT FROM OLD.finished_at
       AND NOT (
         OLD.status = 'helping'
         AND NEW.status = 'done'
         AND OLD.finished_at IS NULL
         AND NEW.finished_at IS NOT NULL
       )
    THEN
      RAISE EXCEPTION
        'Invalid finished_at update.';
    END IF;

    RETURN NEW;
  END IF;

  -- ==========================================================
  -- STUDENT PERMISSIONS
  -- ==========================================================

  IF v_profile_role = 'student'
     AND auth.uid() = OLD.student_id
     AND OLD.status = 'waiting'
     AND NEW.status IN ('waiting', 'left')
     AND NEW.topic IS NOT DISTINCT FROM OLD.topic
     AND NEW.group_id IS NOT DISTINCT FROM OLD.group_id
     AND NEW.helped_at IS NOT DISTINCT FROM OLD.helped_at
     AND NEW.finished_at IS NOT DISTINCT FROM OLD.finished_at
  THEN

    -- Leaving cannot simultaneously modify the question.
    IF NEW.status = 'left'
       AND NEW.question IS DISTINCT FROM OLD.question
    THEN
      RAISE EXCEPTION
        'Cannot edit question while leaving.';
    END IF;

    RETURN NEW;
  END IF;

  -- Reject every other update.
  RAISE EXCEPTION
    'Not authorized to update this queue entry.';
END;
$$;


DROP TRIGGER IF EXISTS validate_queue_update_trigger
ON public.queue_entries;

CREATE TRIGGER validate_queue_update_trigger
BEFORE UPDATE ON public.queue_entries
FOR EACH ROW
EXECUTE FUNCTION public.validate_queue_update();

REVOKE ALL ON FUNCTION public.validate_queue_update()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 2. ROW-LEVEL SECURITY
-- ============================================================

ALTER TABLE public.queue_entries
ENABLE ROW LEVEL SECURITY;

-- Only staff hosts may update their queue.
DROP POLICY IF EXISTS "Hosts can update queue entries"
ON public.queue_entries;

CREATE POLICY "Hosts can update queue entries"
ON public.queue_entries
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.office_hours o
    JOIN public.profiles p
      ON p.id = o.host_id
    WHERE o.id = queue_entries.office_hours_id
      AND o.host_id = auth.uid()
      AND p.role = 'staff'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.office_hours o
    JOIN public.profiles p
      ON p.id = o.host_id
    WHERE o.id = queue_entries.office_hours_id
      AND o.host_id = auth.uid()
      AND p.role = 'staff'
  )
);

-- Students leave by changing status to 'left'.
DROP POLICY IF EXISTS "Allow students to delete own entries"
ON public.queue_entries;

-- Staff deletion is not part of normal queue management.
DROP POLICY IF EXISTS "Hosts can delete queue entries"
ON public.queue_entries;


-- ============================================================
-- 3. VALIDATE QUEUE INSERTS
-- ============================================================

CREATE OR REPLACE FUNCTION public.validate_queue_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_session_status text;
BEGIN

  -- Only students can create their own entries.
  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'student'
  )
  OR NEW.student_id IS DISTINCT FROM auth.uid()
  THEN
    RAISE EXCEPTION
      'Only students can join their own queue.';
  END IF;

  -- New entries must begin in the waiting state.
  IF NEW.status IS DISTINCT FROM 'waiting'
     OR NEW.group_id IS NOT NULL
     OR NEW.helped_at IS NOT NULL
     OR NEW.finished_at IS NOT NULL
  THEN
    RAISE EXCEPTION
      'Invalid initial queue entry state.';
  END IF;

  -- Lock and verify the office-hours session.
  SELECT o.status
  INTO v_session_status
  FROM public.office_hours o
  WHERE o.id = NEW.office_hours_id
  FOR UPDATE;

  -- Only open sessions accept students.
  IF v_session_status IS DISTINCT FROM 'open' THEN
    RAISE EXCEPTION
      'Students can only join open sessions.';
  END IF;

  -- Set the server-side join timestamp.
  NEW.joined_at := now();

  RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS validate_queue_insert_trigger
ON public.queue_entries;

CREATE TRIGGER validate_queue_insert_trigger
BEFORE INSERT ON public.queue_entries
FOR EACH ROW
EXECUTE FUNCTION public.validate_queue_insert();

REVOKE ALL ON FUNCTION public.validate_queue_insert()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 4. PREVENT MULTIPLE ACTIVE ENTRIES
-- ============================================================

-- A student can have one active entry across all sessions.
-- Historical entries are preserved.

CREATE UNIQUE INDEX IF NOT EXISTS
  queue_entries_one_active_entry_per_student
ON public.queue_entries (student_id)
WHERE status IN ('waiting', 'helping');


-- ============================================================
-- 5. REMOVE UNNECESSARY PRIVILEGES
-- ============================================================

REVOKE TRIGGER, TRUNCATE
ON public.queue_entries
FROM anon, authenticated;

REVOKE DELETE
ON public.queue_entries
FROM anon, authenticated;


-- ============================================================
-- END TASK 4.7
-- ============================================================
