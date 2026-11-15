export type QueueStatus =
  'waiting' | 'helping' | 'done' | 'not_present' | 'left';

export interface QueueEntry {
  id: string;
  studentName: string;
  topic: string;
  question: string;
  joinedAt: string;
  status: QueueStatus;
}
