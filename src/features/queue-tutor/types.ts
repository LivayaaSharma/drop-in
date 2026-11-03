export type QueueStatus = 'waiting' | 'helping' | 'done' | 'not_present';
export interface QueueEntry {
  id: string;
  studentName: string;
  topic: string;
  question: string;
  joinedAt: string;
  status: QueueStatus;
}

export interface QueueEntry {
  id: string;
  studentName: string;
  topic: string;
  question: string;
  joinedAt: string;
  status: QueueStatus;
}
