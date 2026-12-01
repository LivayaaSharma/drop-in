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
    };
  });
}
