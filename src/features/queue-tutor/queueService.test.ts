import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchTutorQueue,
  groupTutorStudents,
  updateTutorQueueStatus,
} from './queueService';

const db = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock('../../lib/supabase', () => ({ supabase: db }));

function selectQuery(result: unknown) {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.order.mockResolvedValue(result);
  db.from.mockReturnValue(query);
  return query;
}

function updateQuery(result: unknown) {
  const query = {
    update: vi.fn(),
    eq: vi.fn(),
    select: vi.fn(),
    maybeSingle: vi.fn(),
  };
  query.update.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.select.mockReturnValue(query);
  query.maybeSingle.mockResolvedValue(result);
  db.from.mockReturnValue(query);
  return query;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('fetchTutorQueue', () => {
  it('queries the selected office hours and maps student names, groups and order', async () => {
    const query = selectQuery({
      data: [
        {
          id: 'a', topic: 'Lab', question: 'How?', status: 'waiting',
          joined_at: '2026-12-01T10:00:00Z', group_id: 'group-1',
          student: [{ full_name: 'Alex Student' }],
        },
        {
          id: 'b', topic: 'Exam', question: 'Why?', status: 'helping',
          joined_at: '2026-12-01T10:05:00Z', group_id: null,
          student: null,
        },
      ],
      error: null,
    });

    const entries = await fetchTutorQueue('session-1');

    expect(db.from).toHaveBeenCalledWith('queue_entries');
    expect(query.eq).toHaveBeenCalledWith('office_hours_id', 'session-1');
    expect(query.order).toHaveBeenCalledWith('joined_at', { ascending: true });
    expect(entries).toEqual([
      {
        id: 'a', studentName: 'Alex Student', topic: 'Lab', question: 'How?',
        status: 'waiting', joinedAt: '2026-12-01T10:00:00Z', groupId: 'group-1',
      },
      {
        id: 'b', studentName: 'Unknown student', topic: 'Exam', question: 'Why?',
        status: 'helping', joinedAt: '2026-12-01T10:05:00Z', groupId: null,
      },
    ]);
  });

  it('returns an empty list when no entries exist', async () => {
    selectQuery({ data: null, error: null });
    await expect(fetchTutorQueue('session-1')).resolves.toEqual([]);
  });

  it('surfaces database failures', async () => {
    selectQuery({ data: null, error: { message: 'offline' } });
    await expect(fetchTutorQueue('session-1')).rejects.toThrow('Failed to load tutor queue: offline');
  });

  it('rejects an unexpected database status', async () => {
    selectQuery({
      data: [{ id: 'x', status: 'unknown', student: null }], error: null,
    });
    await expect(fetchTutorQueue('session-1')).rejects.toThrow('Unexpected queue status: unknown');
  });
});

describe('updateTutorQueueStatus', () => {
  it('marks a waiting student helping and writes helped_at', async () => {
    const query = updateQuery({ data: { id: 'entry-1' }, error: null });
    await expect(updateTutorQueueStatus('entry-1', 'waiting', 'helping')).resolves.toBe(true);
    expect(query.update).toHaveBeenCalledWith({
      status: 'helping', helped_at: expect.any(String),
    });
    expect(query.eq).toHaveBeenCalledWith('id', 'entry-1');
    expect(query.eq).toHaveBeenCalledWith('status', 'waiting');
  });

  it('marks a helping student done and writes finished_at', async () => {
    const query = updateQuery({ data: { id: 'entry-1' }, error: null });
    await expect(updateTutorQueueStatus('entry-1', 'helping', 'done')).resolves.toBe(true);
    expect(query.update).toHaveBeenCalledWith({
      status: 'done', finished_at: expect.any(String),
    });
  });

  it('allows marking a waiting student not present', async () => {
    const query = updateQuery({ data: { id: 'entry-1' }, error: null });
    await expect(updateTutorQueueStatus('entry-1', 'waiting', 'not_present')).resolves.toBe(true);
    expect(query.update).toHaveBeenCalledWith({ status: 'not_present' });
  });

  it('rejects forbidden transitions without contacting Supabase', async () => {
    await expect(updateTutorQueueStatus('x', 'waiting', 'done')).rejects.toThrow(/Invalid tutor status change/);
    await expect(updateTutorQueueStatus('x', 'done', 'helping')).rejects.toThrow(/Invalid tutor status change/);
    expect(db.from).not.toHaveBeenCalled();
  });

  it('reports a stale or unauthorized update when no row is returned', async () => {
    updateQuery({ data: null, error: null });
    await expect(updateTutorQueueStatus('x', 'waiting', 'helping')).resolves.toBe(false);
  });

  it('surfaces update failures', async () => {
    updateQuery({ data: null, error: { message: 'permission denied' } });
    await expect(updateTutorQueueStatus('x', 'waiting', 'helping')).rejects.toThrow('permission denied');
  });
});

describe('groupTutorStudents', () => {
  it('groups distinct entries through the atomic RPC', async () => {
    db.rpc.mockResolvedValue({ data: 'group-2', error: null });
    await expect(groupTutorStudents('session-1', ['a', 'b'])).resolves.toBe('group-2');
    expect(db.rpc).toHaveBeenCalledWith('group_tutor_students', {
      p_office_hours_id: 'session-1', p_entry_ids: ['a', 'b'],
    });
  });

  it('rejects fewer than two or duplicate entries before making a request', async () => {
    await expect(groupTutorStudents('session-1', ['a'])).rejects.toThrow(/at least two different/);
    await expect(groupTutorStudents('session-1', ['a', 'a'])).rejects.toThrow(/at least two different/);
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it('surfaces RPC errors and a missing group ID', async () => {
    db.rpc.mockResolvedValueOnce({ data: null, error: { message: 'not authorized' } });
    await expect(groupTutorStudents('session-1', ['a', 'b'])).rejects.toThrow('not authorized');
    db.rpc.mockResolvedValueOnce({ data: null, error: null });
    await expect(groupTutorStudents('session-1', ['a', 'b'])).rejects.toThrow('did not return a group ID');
  });
});
