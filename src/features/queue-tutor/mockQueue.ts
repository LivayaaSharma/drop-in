import type { TutorQueueEntry } from './types';

export const mockQueue: TutorQueueEntry[] = [
  {
    id: '1',
    studentName: 'Livayaa Sharma',
    topic: 'Pointers',
    question: 'Why am I getting a segmentation fault?',
    joinedAt: '2026-10-29T10:00:00',
    status: 'waiting',
    // Student has not been assigned to a group.
    groupId: null,
  },
  {
    id: '2',
    studentName: 'Anthony Edwards Jr.',
    topic: 'Linked Lists',
    question: 'How do I delete a node?',
    joinedAt: '2026-10-29T10:05:00',
    status: 'waiting',
    // Student has not been assigned to a group.
    groupId: null,
  },
  {
    id: '3',
    studentName: 'Joseph Almero',
    topic: 'Recursion',
    question: 'How do I identify my base case?',
    joinedAt: '2026-10-29T10:10:00',
    status: 'waiting',
    // Student has not been assigned to a group.// Student has not been assigned to a group.
    groupId: null,
  },
];
