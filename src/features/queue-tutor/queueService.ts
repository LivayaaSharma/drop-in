import { supabase } from '../../lib/supabase';
import type { TutorQueueEntry, QueueStatus } from './types';

// Lists the valid statuses a student can have in the queue.
const validStatuses: QueueStatus[] = [
  'waiting',
  'helping',
  'done',
  'not_present',
  'left',
];

// Checks whether a status returned by Supabase is valid.
function isQueueStatus(value: string): value is QueueStatus {
  return validStatuses.some((status) => status === value);
}

// Gets the student's name from their Supabase profile.
// Handles both array and object responses, with a fallback if no name exists.
function getStudentName(
  student: { full_name: string | null } | { full_name: string | null }[] | null,
): string {
  const profile = Array.isArray(student) ? student[0] : student;

  return profile?.full_name ?? 'Unknown student';
}

// Fetches the queue for one office hours session from Supabase.
export async function fetchTutorQueue(
  officeHoursId: string,
): Promise<TutorQueueEntry[]> {
  const { data, error } = await supabase
    .from('queue_entries')
    .select(
      `
      id,
      topic,
      question,
      status,
      joined_at,
      group_id,
      student:profiles!queue_entries_student_id_fkey (
        full_name
      )
      `,
    )
    // Only fetch students belonging to the selected session.
    .eq('office_hours_id', officeHoursId)
    // Sort by join time, putting students who arrived first at the top.
    .order('joined_at', { ascending: true });

  // Report database errors so the UI can display an error message.
  if (error) {
    throw new Error(`Failed to load tutor queue: ${error.message}`);
  }

  // Convert database records into the format expected by the Tutor Queue UI.
  return (data ?? []).map((entry) => {
    // Reject unexpected statuses instead of displaying incorrect queue data.
    if (!isQueueStatus(entry.status)) {
      throw new Error(`Unexpected queue status: ${entry.status}`);
    }

    return {
      id: entry.id,
      studentName: getStudentName(entry.student),
      topic: entry.topic,
      question: entry.question,
      joinedAt: entry.joined_at,
      status: entry.status,
      // Preserve the student's group assignment from Supabase.
      groupId: entry.group_id,
    };
  });
}

/**
 * Saves a tutor's status change to Supabase.
 * Checks the previous status to prevent conflicting tutor actions.
 */
export async function updateTutorQueueStatus(
  entryId: string,
  expectedStatus: QueueStatus,
  newStatus: QueueStatus,
): Promise<boolean> {
  // Only allow tutor status transitions defined in our logic spec.
  const allowed =
    (expectedStatus === 'waiting' &&
      (newStatus === 'helping' || newStatus === 'not_present')) ||
    (expectedStatus === 'helping' &&
      (newStatus === 'done' || newStatus === 'not_present'));

  if (!allowed) {
    throw new Error(
      `Invalid tutor status change: ${expectedStatus} → ${newStatus}`,
    );
  }

  // Record when tutoring starts or finishes.
  const timestamp = new Date().toISOString();

  const updates = {
    status: newStatus,
    ...(newStatus === 'helping' && { helped_at: timestamp }),
    ...(newStatus === 'done' && { finished_at: timestamp }),
  };

  // Only update the entry if its previous status still matches.
  const { data, error } = await supabase
    .from('queue_entries')
    .update(updates)
    .eq('id', entryId)
    .eq('status', expectedStatus)
    .select('id')
    .maybeSingle();

  // Report database errors to the Tutor Queue page.
  if (error) {
    throw new Error(`Failed to update tutor queue: ${error.message}`);
  }

  // False means the update matched no row.
  return data !== null;
}

// Groups selected waiting students in Supabase.
export async function groupTutorStudents(
  officeHoursId: string,
  entryIds: string[],
): Promise<string> {
  // A group must contain at least two different queue entries.
  if (
    new Set(entryIds).size < 2 ||
    new Set(entryIds).size !== entryIds.length
  ) {
    throw new Error('Select at least two different students.');
  }

  // The database verifies tutor access and assigns one shared group ID.
  const { data, error } = await supabase.rpc('group_tutor_students', {
    p_office_hours_id: officeHoursId,
    p_entry_ids: entryIds,
  });

  if (error) {
    throw new Error(`Failed to group students: ${error.message}`);
  }

  // Return the group ID assigned by Supabase.
  if (typeof data !== 'string') {
    throw new Error('Supabase did not return a group ID.');
  }

  return data;
}
