import { describe, it, expect } from 'vitest';
import { getPosition, peopleAhead, waitingForSession } from './queueRules';
import type { QueueEntry } from './types';

// A tiny factory so each test only spells out the fields that matter for it.
// Everything else gets a sensible default (a waiting entry in session 'oh-1').
function makeEntry(over: Partial<QueueEntry> = {}): QueueEntry {
  return {
    id: 'qe-default',
    office_hours_id: 'oh-1',
    student_id: 'stu-x',
    topic: 'Homework',
    question: 'q',
    status: 'waiting',
    joined_at: '2026-10-30T14:00:00Z',
    helped_at: null,
    finished_at: null,
    group_id: null,
    ...over,
  };
}

describe('getPosition', () => {
  // Proves: the earliest waiting joiner is #1, not #0 or #2.
  it('gives the earliest waiting joiner position 1', () => {
    const entries = [
      makeEntry({ id: 'a', joined_at: '2026-10-30T14:00:00Z' }),
      makeEntry({ id: 'b', joined_at: '2026-10-30T14:05:00Z' }),
    ];
    expect(getPosition(entries, 'a')).toBe(1);
    expect(getPosition(entries, 'b')).toBe(2);
  });

  // Proves: only 'waiting' takes a spot. Someone being helped (or done/left/
  // not_present) ahead of you does NOT push your number up.
  it('skips non-waiting entries that joined earlier', () => {
    for (const parked of ['helping', 'done', 'left', 'not_present'] as const) {
      const entries = [
        makeEntry({ id: 'ahead', joined_at: '2026-10-30T14:00:00Z', status: parked }),
        makeEntry({ id: 'me', joined_at: '2026-10-30T14:05:00Z' }),
      ];
      expect(getPosition(entries, 'me')).toBe(1);
    }
  });

  // Proves: your line is your session only. A longer line next door is ignored.
  it('ignores waiting entries from other sessions', () => {
    const entries = [
      makeEntry({ id: 'other', office_hours_id: 'oh-2', joined_at: '2026-10-30T14:00:00Z' }),
      makeEntry({ id: 'me', office_hours_id: 'oh-1', joined_at: '2026-10-30T14:05:00Z' }),
    ];
    expect(getPosition(entries, 'me')).toBe(1);
  });

  // Proves: identical join times never tie. Smaller id wins, so order is stable.
  it('breaks equal join times by id', () => {
    const entries = [
      makeEntry({ id: 'b', joined_at: '2026-10-30T14:00:00Z' }),
      makeEntry({ id: 'a', joined_at: '2026-10-30T14:00:00Z' }),
    ];
    expect(getPosition(entries, 'a')).toBe(1);
    expect(getPosition(entries, 'b')).toBe(2);
  });

  // Proves: 0 is the "not in line" signal for a missing id...
  it('returns 0 when the entry id is not in the list', () => {
    const entries = [makeEntry({ id: 'a' })];
    expect(getPosition(entries, 'nope')).toBe(0);
  });

  // ...and also for an entry that exists but is no longer waiting.
  it('returns 0 for an entry that is not waiting', () => {
    const entries = [makeEntry({ id: 'a', status: 'done' })];
    expect(getPosition(entries, 'a')).toBe(0);
  });

  // Proves the core live-queue promise: when the person ahead leaves, you move up.
  it('moves everyone up when the person ahead leaves', () => {
    const ahead = makeEntry({ id: 'ahead', joined_at: '2026-10-30T14:00:00Z' });
    const me = makeEntry({ id: 'me', joined_at: '2026-10-30T14:05:00Z' });

    expect(getPosition([ahead, me], 'me')).toBe(2);

    const afterLeave = [{ ...ahead, status: 'left' as const }, me];
    expect(getPosition(afterLeave, 'me')).toBe(1);
  });
});

describe('peopleAhead', () => {
  // Proves: "people ahead of you" is position minus one.
  it('is one less than the position', () => {
    const entries = [
      makeEntry({ id: 'a', joined_at: '2026-10-30T14:00:00Z' }),
      makeEntry({ id: 'b', joined_at: '2026-10-30T14:05:00Z' }),
      makeEntry({ id: 'me', joined_at: '2026-10-30T14:10:00Z' }),
    ];
    expect(getPosition(entries, 'me')).toBe(3);
    expect(peopleAhead(entries, 'me')).toBe(2);
  });

  // Proves: not in line shows 0 ahead, never -1.
  it('is 0 when you are not in line', () => {
    const entries = [makeEntry({ id: 'a', status: 'done' })];
    expect(peopleAhead(entries, 'a')).toBe(0);
    expect(peopleAhead(entries, 'missing')).toBe(0);
  });
});

describe('waitingForSession', () => {
  // Proves: the dots/order the student sees are this session's waiting entries,
  // earliest first, ties broken by id — the single order the tutor view shares.
  it('returns only this session\'s waiting entries, in line order', () => {
    const entries = [
      makeEntry({ id: 'a', office_hours_id: 'oh-1', joined_at: '2026-10-30T14:05:00Z' }),
      makeEntry({ id: 'b', office_hours_id: 'oh-1', joined_at: '2026-10-30T14:00:00Z' }),
      makeEntry({ id: 'e', office_hours_id: 'oh-1', joined_at: '2026-10-30T14:00:00Z' }),
      makeEntry({ id: 'helped', office_hours_id: 'oh-1', status: 'helping' }),
      makeEntry({ id: 'other', office_hours_id: 'oh-2', joined_at: '2026-10-30T13:00:00Z' }),
    ];

    const ids = waitingForSession(entries, 'oh-1').map((entry) => entry.id);
    expect(ids).toEqual(['b', 'e', 'a']);
  });

  it('returns an empty list when nobody is waiting', () => {
    const entries = [makeEntry({ id: 'a', status: 'done' })];
    expect(waitingForSession(entries, 'oh-1')).toEqual([]);
  });
});
