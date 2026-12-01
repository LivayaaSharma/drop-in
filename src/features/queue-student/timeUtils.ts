
// Formats office hours start and end times into a readable range.
// Shared by SessionCard and JoinQueueForm.
export function formatTimeRange(startIso: string, endIso: string): string {
  const opts: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
  };

  return `${new Date(startIso).toLocaleTimeString([], opts)} – ${new Date(
    endIso,
  ).toLocaleTimeString([], opts)}`;
}
