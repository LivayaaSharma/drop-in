import type { OfficeHour } from '../schedule/types';
import type { QueueEntry } from './types';

export const CURRENT_STUDENT_ID = 'stu-1111-1111-1111';

// Display names for session hosts (tutors/professors). Stand-in until sessions
// join to the profiles table for the real name. Keyed by host_id.
const mockHosts: Record<string, string> = {
  'tutor-2001': 'Priya Nathan',
  'tutor-2002': 'Marcus Lee',
  'tutor-2003': 'Dana Okafor',
};

export function getHostName(hostId: string): string {
  return mockHosts[hostId] ?? 'Staff';
}

export const mockSessions: OfficeHour[] = [
  {
    id: 'oh-1001',
    host_id: 'tutor-2001',
    course: 'CS180',
    topic: 'React & Component Design',
    location: 'WCH 110',
    starts_at: '2026-10-30T14:00:00Z',
    ends_at: '2026-10-30T16:00:00Z',
    status: 'open',
  },
  {
    id: 'oh-1002',
    host_id: 'tutor-2002',
    course: 'CS180',
    topic: 'Database Schema Review',
    location: 'WCH 202',
    starts_at: '2026-10-30T15:00:00Z',
    ends_at: '2026-10-30T17:00:00Z',
    status: 'open',
  },
  {
    id: 'oh-1003',
    host_id: 'tutor-2001',
    course: 'CS141',
    location: 'Sproul 1207',
    starts_at: '2026-10-31T10:00:00Z',
    ends_at: '2026-10-31T12:00:00Z',
    status: 'open',
  },
  {
    id: 'oh-1004',
    host_id: 'tutor-2003',
    course: 'CS180',
    topic: 'Sprint Planning',
    location: 'WCH 110',
    starts_at: '2026-10-29T09:00:00Z',
    ends_at: '2026-10-29T11:00:00Z',
    status: 'closed',
  },
];

export const mockQueueEntries: QueueEntry[] = [
  {
    id: 'qe-3001',
    office_hours_id: 'oh-1001',
    student_id: 'stu-0000-0000-0001',
    topic: 'Props vs State',
    question: 'When should I use props instead of local state?',
    status: 'waiting',
    joined_at: '2026-10-30T14:05:00Z',
    helped_at: null,
    finished_at: null,
    group_id: null,
  },
  {
    id: 'qe-3002',
    office_hours_id: 'oh-1001',
    student_id: CURRENT_STUDENT_ID,
    topic: 'useEffect cleanup',
    question: 'My subscription listener keeps firing twice after re-render',
    status: 'waiting',
    joined_at: '2026-10-30T14:08:00Z',
    helped_at: null,
    finished_at: null,
    group_id: null,
  },
  {
    id: 'qe-3003',
    office_hours_id: 'oh-1001',
    student_id: 'stu-0000-0000-0003',
    topic: 'Props vs State',
    question: 'How do I pass data from child to parent component?',
    status: 'waiting',
    joined_at: '2026-10-30T14:12:00Z',
    helped_at: null,
    finished_at: null,
    group_id: null,
  },
  {
    id: 'qe-3004',
    office_hours_id: 'oh-1002',
    student_id: 'stu-0000-0000-0004',
    topic: 'Foreign keys',
    question: 'Why does my insert fail with a reference error?',
    status: 'helping',
    joined_at: '2026-10-30T15:01:00Z',
    helped_at: '2026-10-30T15:10:00Z',
    finished_at: null,
    group_id: null,
  },
];
