import { supabase } from '../../lib/supabase';
import type { TutorQueueEntry, QueueStatus } from './types';

const validStatuses: QueueStatus[] = [
  'waiting',
  'helping',
  'done',
  'not_present',
  'left',
];

function isQueueStatus(value: string): value is QueueStatus {
  return validStatuses.some((status) => status === value);
}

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
    .eq('office_hours_id', officeHoursId)
    .order('joined_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to load tutor queue: ${error.message}`);
  }

  return (data ?? []).map((entry) => {
    if (!isQueueStatus(entry.status)) {
      throw new Error(`Unexpected queue status: ${entry.status}`);
    }

    return {
      id: entry.id,
      studentName: entry.student?.[0]?.full_name ?? 'Unknown student',
      topic: entry.topic,
      question: entry.question,
      joinedAt: entry.joined_at,
      status: entry.status,
    };
  });
}
