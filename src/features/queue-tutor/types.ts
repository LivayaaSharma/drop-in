import type { QueueEntryStatus } from '../queue-student/types';

export type QueueStatus = QueueEntryStatus;

export interface TutorQueueEntry {
  id: string;
  studentName: string;
  topic: string;
  question: string;
  joinedAt: string;
  status: QueueStatus;

  // Students in the same group share this UUID.
  groupId: string | null;
}
