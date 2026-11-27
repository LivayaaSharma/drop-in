import type { QueueEntry } from './types';
import { mockQueueEntries, CURRENT_STUDENT_ID } from './mockData';

// Pages depend on this interface, never on Supabase directly. There are two
// implementations: FakeQueueService (in-memory, below) and later a
// SupabaseQueueService (real DB + Realtime). Swapping one for the other is a
// one-line change. See NOTES-queue-logic-design.
//
// NOTE: the tutor-side methods (markHelping/markDone/markNotPresent/group) are
// part of the shared QueueService in our design doc, but belong to Ryan's area.
// This file is a proposal — the final home is likely src/lib (team decision).

export type Unsubscribe = () => void;

export interface QueueService {
  // student side
  join(
    officeHoursId: string,
    topic: string,
    question: string
  ): Promise<QueueEntry>;
  editQuestion(entryId: string, question: string): Promise<void>;
  leave(entryId: string): Promise<void>;
  watchQueue(
    officeHoursId: string,
    onChange: (entries: QueueEntry[]) => void
  ): Unsubscribe;

  // tutor side (Ryan's area — included because the service is shared)
  markHelping(entryId: string): Promise<void>;
  markDone(entryId: string): Promise<void>;
  markNotPresent(entryId: string): Promise<void>;
  group(entryIds: string[]): Promise<void>;
}

export class FakeQueueService implements QueueService {
  private entries: QueueEntry[];
  private listeners = new Map<string, Set<(e: QueueEntry[]) => void>>();

  constructor(seed: QueueEntry[] = mockQueueEntries) {
    this.entries = [...seed];
  }

  async join(
    officeHoursId: string,
    topic: string,
    question: string
  ): Promise<QueueEntry> {
    const alreadyActive = this.entries.some(
      (e) =>
        e.office_hours_id === officeHoursId &&
        e.student_id === CURRENT_STUDENT_ID &&
        (e.status === 'waiting' || e.status === 'helping')
    );
    if (alreadyActive) {
      throw new Error('You are already in line for this session.');
    }

    const entry: QueueEntry = {
      id: crypto.randomUUID(),
      office_hours_id: officeHoursId,
      student_id: CURRENT_STUDENT_ID,
      topic,
      question,
      status: 'waiting',
      joined_at: new Date().toISOString(),
      helped_at: null,
      finished_at: null,
      group_id: null,
    };
    this.entries.push(entry);
    this.notify(officeHoursId);
    return entry;
  }

  async editQuestion(entryId: string, question: string): Promise<void> {
    // Editing is only allowed while waiting. If a tutor has already moved the
    // student to 'helping' (or any other status), reject the edit. See spec 7.3
    // and the allowed-transitions table 8.4 (waiting -> waiting only).
    const entry = this.entries.find((e) => e.id === entryId);
    if (entry && entry.status !== 'waiting') {
      throw new Error("You can only edit your question while you're waiting in line.");
    }
    this.update(entryId, (e) => ({ ...e, question }));
  }

  async leave(entryId: string): Promise<void> {
    // Leaving is only allowed while waiting (spec 7.4, transition waiting ->
    // left). Once being helped or finished, leaving is rejected.
    const entry = this.entries.find((e) => e.id === entryId);
    if (entry && entry.status !== 'waiting') {
      throw new Error("You can only leave the line while you're waiting.");
    }
    this.update(entryId, (e) => ({ ...e, status: 'left' }));
  }

  watchQueue(
    officeHoursId: string,
    onChange: (entries: QueueEntry[]) => void
  ): Unsubscribe {
    const set = this.listeners.get(officeHoursId) ?? new Set();
    set.add(onChange);
    this.listeners.set(officeHoursId, set);
    onChange(this.forSession(officeHoursId)); // fire once with current state
    return () => set.delete(onChange);
  }

  async markHelping(entryId: string): Promise<void> {
    this.update(entryId, (e) => ({
      ...e,
      status: 'helping',
      helped_at: new Date().toISOString(),
    }));
  }

  async markDone(entryId: string): Promise<void> {
    this.update(entryId, (e) => ({
      ...e,
      status: 'done',
      finished_at: new Date().toISOString(),
    }));
  }

  async markNotPresent(entryId: string): Promise<void> {
    this.update(entryId, (e) => ({ ...e, status: 'not_present' }));
  }

  async group(entryIds: string[]): Promise<void> {
    const groupId = crypto.randomUUID();
    for (const id of entryIds) {
      this.update(id, (e) => ({ ...e, group_id: groupId }), false);
    }
    this.notifyAll();
  }

  private update(
    entryId: string,
    change: (e: QueueEntry) => QueueEntry,
    notify = true
  ): void {
    const current = this.entries.find((e) => e.id === entryId);
    if (!current) return;
    this.entries = this.entries.map((e) => (e.id === entryId ? change(e) : e));
    if (notify) this.notify(current.office_hours_id);
  }

  private forSession(officeHoursId: string): QueueEntry[] {
    return this.entries.filter((e) => e.office_hours_id === officeHoursId);
  }

  private notify(officeHoursId: string): void {
    const set = this.listeners.get(officeHoursId);
    if (!set) return;
    const snapshot = this.forSession(officeHoursId);
    set.forEach((cb) => cb(snapshot));
  }

  private notifyAll(): void {
    this.listeners.forEach((_set, officeHoursId) => this.notify(officeHoursId));
  }
}
