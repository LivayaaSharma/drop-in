import { describe, it, expect } from 'vitest';
import { FakeQueueService } from './queueService';
import { CURRENT_STUDENT_ID } from './mockData';
import type { QueueEntry } from './types';

// Each test gets its own service seeded with an empty line, so tests never
// share state. The fake is in-memory and stands in for the real Supabase
// service; it follows the same rules so the UI behaves the same with both.

describe('FakeQueueService', () => {
  it('join adds a waiting entry for the current student', async () => {
    const svc = new FakeQueueService([]);

    const entry = await svc.join('oh-1', 'Homework', 'Why does my build fail?');

    expect(entry.status).toBe('waiting');
    expect(entry.office_hours_id).toBe('oh-1');
    expect(entry.student_id).toBe(CURRENT_STUDENT_ID);
    expect(entry.topic).toBe('Homework');
    expect(entry.question).toBe('Why does my build fail?');
    // The database (or fake) fills these, not the caller.
    expect(entry.id).toBeTruthy();
    expect(entry.joined_at).toBeTruthy();
    expect(entry.helped_at).toBeNull();
    expect(entry.finished_at).toBeNull();
    expect(entry.group_id).toBeNull();
  });

  it('throws when the student already has an active entry in the session', async () => {
    const svc = new FakeQueueService([]);
    await svc.join('oh-1', 'Homework', 'first question');

    await expect(svc.join('oh-1', 'Lab', 'second question')).rejects.toThrow(
      /already in line/i
    );
  });

  it('leave sets the entry status to left', async () => {
    const svc = new FakeQueueService([]);
    const entry = await svc.join('oh-1', 'Homework', 'my question');

    let latest: QueueEntry[] = [];
    const stop = svc.watchQueue('oh-1', (entries) => {
      latest = entries;
    });

    await svc.leave(entry.id);

    const mine = latest.find((e) => e.id === entry.id);
    expect(mine?.status).toBe('left');
    stop();
  });

  it('watchQueue fires immediately, fires on change, and stops after unsubscribe', async () => {
    const svc = new FakeQueueService([]);
    const entry = await svc.join('oh-1', 'Homework', 'original question');

    let count = 0;
    let last: QueueEntry[] = [];
    const stop = svc.watchQueue('oh-1', (entries) => {
      count++;
      last = entries;
    });

    // Fired once immediately with the current state.
    expect(count).toBe(1);
    expect(last.find((e) => e.id === entry.id)?.question).toBe('original question');

    // Fires again on a change, and hands over the updated list.
    await svc.editQuestion(entry.id, 'updated question');
    expect(count).toBe(2);
    expect(last.find((e) => e.id === entry.id)?.question).toBe('updated question');

    // After unsubscribing, further changes do not call back.
    stop();
    await svc.editQuestion(entry.id, 'ignored change');
    expect(count).toBe(2);
  });

  // Once a tutor moves you to 'helping', you can no longer change your question
  // or leave the line yourself. Proves the waiting-only guard (spec 7.3 / 7.4).
  it('rejects an edit or a leave after a tutor started helping', async () => {
    const svc = new FakeQueueService([]);
    const entry = await svc.join('oh-1', 'Homework', 'my question');
    await svc.markHelping(entry.id);

    await expect(svc.editQuestion(entry.id, 'new text')).rejects.toThrow(/waiting/i);
    await expect(svc.leave(entry.id)).rejects.toThrow(/waiting/i);
  });
});
