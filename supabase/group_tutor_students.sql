
-- Run after schema.sql and rls.sql.
-- Groups waiting students in one transaction.

CREATE OR REPLACE FUNCTION public.group_tutor_students(
  p_office_hours_id uuid,
  p_entry_ids uuid[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_group_id uuid := gen_random_uuid();
  v_count integer;
  v_updated integer;
BEGIN
  -- Require at least two distinct queue entries.
  IF p_entry_ids IS NULL
     OR array_length(p_entry_ids, 1) < 2
     OR array_position(p_entry_ids, NULL) IS NOT NULL
     OR (
       SELECT COUNT(DISTINCT id)
       FROM unnest(p_entry_ids) AS selected(id)
     ) <> array_length(p_entry_ids, 1)
  THEN
    RAISE EXCEPTION 'Select at least two different queue entries.';
  END IF;

  -- Only staff hosting this session may group students.
  IF NOT EXISTS (
    SELECT 1
    FROM public.office_hours o
    JOIN public.profiles p ON p.id = o.host_id
    WHERE o.id = p_office_hours_id
      AND o.host_id = auth.uid()
      AND p.role = 'staff'
  ) THEN
    RAISE EXCEPTION 'You are not authorized to group this queue.';
  END IF;


  -- Lock the selected rows to prevent conflicting updates.
  PERFORM id
  FROM public.queue_entries
  WHERE id = ANY(p_entry_ids)
  ORDER BY id
  FOR UPDATE;

  -- All entries must be waiting, ungrouped, and in the same session.
  SELECT COUNT(*)
  INTO v_count
  FROM public.queue_entries
  WHERE id = ANY(p_entry_ids)
    AND office_hours_id = p_office_hours_id
    AND status = 'waiting'
    AND group_id IS NULL;

  IF v_count <> array_length(p_entry_ids, 1) THEN
    RAISE EXCEPTION 'Selected entries are no longer eligible for grouping.';
  END IF;

  -- Assign the same group UUID to every selected entry.
  UPDATE public.queue_entries
  SET group_id = v_group_id
  WHERE id = ANY(p_entry_ids)
    AND office_hours_id = p_office_hours_id
    AND status = 'waiting'
    AND group_id IS NULL;

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated <> v_count THEN
    RAISE EXCEPTION 'Could not update every selected entry.';
  END IF;

  RETURN v_group_id;
END;
$$;

-- Restrict calls to authenticated users.
-- The function also verifies that the caller hosts the session.
REVOKE ALL ON FUNCTION public.group_tutor_students(uuid, uuid[])
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.group_tutor_students(uuid, uuid[])
TO authenticated;
