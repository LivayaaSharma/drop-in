export type QueueEntryStatus = 'waiting' | 'helping' | 'done' | 'not_present' | 'left';

export type QueueEntry = {
  id: string;
  office_hours_id: string;
  student_id: string;
  topic: string;
  question: string;
  status: QueueEntryStatus;
  joined_at: string;
  helped_at: string | null;
  finished_at: string | null;
  group_id: string | null;
};

export type NewQueueEntry = Pick<QueueEntry, 'office_hours_id' | 'topic' | 'question'>;
