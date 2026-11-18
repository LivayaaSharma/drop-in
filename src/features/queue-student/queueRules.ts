import type { QueueEntry } from './types';

// Position is derived from the list, never stored. See NOTES-queue-logic-design.
// A student's position = how many waiting entries in the same session joined
// before them, plus one. Only 'waiting' entries occupy a spot in line.

export function getPosition(entries: QueueEntry[], entryId: string): number {
  const mine = entries.find((entry) => entry.id === entryId);
  if (!mine || mine.status !== 'waiting') return 0; // 0 means "not in line"

  const ahead = entries.filter(
    (entry) =>
      entry.office_hours_id === mine.office_hours_id &&
      entry.status === 'waiting' &&
      isBefore(entry, mine)
  );

  return ahead.length + 1;
}

export function peopleAhead(entries: QueueEntry[], entryId: string): number {
  const position = getPosition(entries, entryId);
  return position === 0 ? 0 : position - 1;
}

export function waitingForSession(
  entries: QueueEntry[],
  officeHoursId: string
): QueueEntry[] {
  return entries
    .filter(
      (entry) =>
        entry.office_hours_id === officeHoursId && entry.status === 'waiting'
    )
    .sort((a, b) => (isBefore(a, b) ? -1 : 1));
}

// Earlier joiner is "before". If two joined at the same instant, break the tie
// on id so the order is always deterministic.
function isBefore(a: QueueEntry, b: QueueEntry): boolean {
  if (a.joined_at !== b.joined_at) return a.joined_at < b.joined_at;
  return a.id < b.id;
}
