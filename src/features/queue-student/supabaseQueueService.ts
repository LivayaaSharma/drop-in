import { supabase } from '../../lib/supabase';
import type { QueueEntry } from './types';
import type { OfficeHour } from '../schedule/types';

// Student-side data access for the queue, talking to Supabase.
// Mirrors the tutor service (queue-tutor/queueService.ts) and the logic spec
// section 6. The pure helpers in queueRules.ts (getPosition, peopleAhead,
// waitingForSession) work directly on the rows these functions return.

// The queue_entries columns we read. Matches the QueueEntry type one-to-one.
const ENTRY_COLUMNS =
  'id, office_hours_id, student_id, topic, question, status, joined_at, helped_at, finished_at, group_id';

// Every session a student can currently join.
export async function fetchOpenSessions(): Promise<OfficeHour[]> {
  const { data, error } = await supabase
    .from('office_hours')
    .select('*')
    .eq('status', 'open')
    .order('starts_at', { ascending: true });

  if (error) throw new Error(`Couldn't load open sessions: ${error.message}`);
  return (data ?? []) as OfficeHour[];
}

// How many students are waiting in each of the given sessions.
export async function fetchWaitingCounts(
  sessionIds: string[],
): Promise<Record<string, number>> {
  if (sessionIds.length === 0) return {};

  const { data, error } = await supabase
    .from('queue_entries')
    .select('office_hours_id')
    .in('office_hours_id', sessionIds)
    .eq('status', 'waiting');

  if (error) throw new Error(`Couldn't load waiting counts: ${error.message}`);

  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as { office_hours_id: string }[]) {
    counts[row.office_hours_id] = (counts[row.office_hours_id] ?? 0) + 1;
  }
  return counts;
}

// One session by id, for the join page header.
export async function fetchSession(
  officeHoursId: string,
): Promise<OfficeHour | null> {
  const { data, error } = await supabase
    .from('office_hours')
    .select('*')
    .eq('id', officeHoursId)
    .maybeSingle();

  if (error) throw new Error(`Couldn't load the session: ${error.message}`);
  return (data as OfficeHour) ?? null;
}

// The student's one active entry (waiting or helping), across all sessions.
// Spec 4.2 / 7.1: a student has at most one active entry, and we always ask the
// database rather than trusting the browser, so a refresh never loses the spot.
export async function fetchMyActiveEntry(
  studentId: string,
): Promise<QueueEntry | null> {
  const { data, error } = await supabase
    .from('queue_entries')
    .select(ENTRY_COLUMNS)
    .eq('student_id', studentId)
    .in('status', ['waiting', 'helping'])
    .order('joined_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Couldn't find your place in line: ${error.message}`);
  return (data as QueueEntry) ?? null;
}

// Every entry in a session (used to calculate position with queueRules).
export async function fetchSessionEntries(
  officeHoursId: string,
): Promise<QueueEntry[]> {
  const { data, error } = await supabase
    .from('queue_entries')
    .select(ENTRY_COLUMNS)
    .eq('office_hours_id', officeHoursId);

  if (error) throw new Error(`Couldn't load the queue: ${error.message}`);
  return (data ?? []) as QueueEntry[];
}

// Join a session's queue. We send only these four fields; the database fills
// id, status ('waiting') and joined_at (spec 4.4).
export async function joinQueue(
  officeHoursId: string,
  studentId: string,
  topic: string,
  question: string,
): Promise<QueueEntry> {
  const { data, error } = await supabase
    .from('queue_entries')
    .insert({
      office_hours_id: officeHoursId,
      student_id: studentId,
      topic,
      question,
    })
    .select(ENTRY_COLUMNS)
    .single();

  if (error) throw toJoinError(error);
  return data as QueueEntry;
}

// Edit the question, only while still waiting. The `.eq('status', 'waiting')`
// means the update matches no row if a tutor already started helping, so the
// database enforces the rule too. Returns false in that case.
export async function editQuestion(
  entryId: string,
  question: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from('queue_entries')
    .update({ question })
    .eq('id', entryId)
    .eq('status', 'waiting')
    .select('id')
    .maybeSingle();

  if (error) throw new Error(`Couldn't save your edit: ${error.message}`);
  return data !== null;
}

// Leave the line (soft delete to 'left'), only while waiting.
export async function leaveQueue(entryId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('queue_entries')
    .update({ status: 'left' })
    .eq('id', entryId)
    .eq('status', 'waiting')
    .select('id')
    .maybeSingle();

  if (error) throw new Error(`Couldn't leave the line: ${error.message}`);
  return data !== null;
}

// Live updates for one session's queue. Re-fetches the full list on any change
// (simpler and always correct), plus on reconnect and when the tab becomes
// visible again, so a sleep or wifi drop self-heals. Returns an unsubscribe fn.
export function watchSessionEntries(
  officeHoursId: string,
  onChange: (entries: QueueEntry[]) => void,
  onError?: (message: string) => void,
): () => void {
  async function refresh() {
    try {
      onChange(await fetchSessionEntries(officeHoursId));
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Live update failed.');
    }
  }

  const channel = supabase
    .channel(`student-queue-${officeHoursId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'queue_entries',
        filter: `office_hours_id=eq.${officeHoursId}`,
      },
      () => void refresh(),
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') void refresh();
    });

  function handleVisibility() {
    if (document.visibilityState === 'visible') void refresh();
  }
  document.addEventListener('visibilitychange', handleVisibility);

  return () => {
    document.removeEventListener('visibilitychange', handleVisibility);
    void supabase.removeChannel(channel);
  };
}

// Live updates for one session's own row (status open -> closed / canceled), so
// the waiting view reacts the moment a tutor closes or cancels, with no refresh.
// Same shape as watchSessionEntries: re-fetch on any change, on reconnect, and
// when the tab becomes visible again. Returns an unsubscribe function.
export function watchSessionRow(
  officeHoursId: string,
  onChange: (session: OfficeHour | null) => void,
  onError?: (message: string) => void,
): () => void {
  async function refresh() {
    try {
      onChange(await fetchSession(officeHoursId));
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Live update failed.');
    }
  }

  const channel = supabase
    .channel(`student-session-${officeHoursId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'office_hours',
        filter: `id=eq.${officeHoursId}`,
      },
      () => void refresh(),
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') void refresh();
    });

  function handleVisibility() {
    if (document.visibilityState === 'visible') void refresh();
  }
  document.addEventListener('visibilitychange', handleVisibility);

  return () => {
    document.removeEventListener('visibilitychange', handleVisibility);
    void supabase.removeChannel(channel);
  };
}

// Live updates for the open-sessions list. Fires onChange whenever an office
// hours row changes (a session is opened, closed, or canceled) or a queue entry
// changes (so the "N in line" counts stay fresh). The caller re-fetches the list
// in response. Also fires when the tab becomes visible again. Returns unsubscribe.
export function subscribeOpenSessions(onChange: () => void): () => void {
  const channel = supabase
    .channel('student-open-sessions')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'office_hours' },
      () => onChange(),
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'queue_entries' },
      () => onChange(),
    )
    .subscribe();

  function handleVisibility() {
    if (document.visibilityState === 'visible') onChange();
  }
  document.addEventListener('visibilitychange', handleVisibility);

  return () => {
    document.removeEventListener('visibilitychange', handleVisibility);
    void supabase.removeChannel(channel);
  };
}

// Turn a Postgres error from a join into a student-friendly message (spec 4.5).
function toJoinError(error: { code?: string; message: string }): Error {
  if (error.code === '23505') return new Error("You're already in a line.");
  if (error.code === '42501')
    return new Error("This session isn't open right now.");
  return new Error("Couldn't join. Please try again.");
}
