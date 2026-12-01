
ALTER TABLE public.queue_entries ENABLE ROW LEVEL SECURITY;

--allow authenticated users to view queue entries
CREATE POLICY "Allow authenticated users to view queue"
ON public.queue_entries
FOR SELECT
TO authenticated
USING (true);

-- allow students to insert their own queue entries
CREATE POLICY "Allow students to join queue"
ON public.queue_entries
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = student_id
);

--allow students to update their own entries
CREATE POLICY "Allow students to update own entries"
ON public.queue_entries
FOR UPDATE
TO authenticated
USING (
    auth.uid() = student_id
)
WITH CHECK (
    auth.uid() = student_id
);

-- allow students to delete their own entries
CREATE POLICY "Allow students to delete own entries"
ON public.queue_entries
FOR DELETE
TO authenticated
USING (
    auth.uid() = student_id
);

-- permissions
GRANT SELECT, INSERT, UPDATE, DELETE
ON public.queue_entries TO authenticated;

--allow tutors and professors to update entries in their own office hours
CREATE POLICY "Hosts can update queue entries"
ON public.queue_entries
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.office_hours o
        WHERE o.id = queue_entries.office_hours_id
          AND o.host_id = auth.uid()
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.office_hours o
        WHERE o.id = queue_entries.office_hours_id
          AND o.host_id = auth.uid()
    )
);

--allow tutors and professors to delete entries in their own office hours
CREATE POLICY "Hosts can delete queue entries"
ON public.queue_entries
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.office_hours o
        WHERE o.id = queue_entries.office_hours_id
          AND o.host_id = auth.uid()
    )
);
