import type { OfficeHour } from '../schedule/types';
import { mockSessions, mockQueueEntries } from './mockData';

function formatTimeRange(startIso: string, endIso: string): string {
  const options: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
  };
  const start = new Date(startIso).toLocaleTimeString([], options);
  const end = new Date(endIso).toLocaleTimeString([], options);
  return `${start} – ${end}`;
}

function waitingCount(sessionId: string): number {
  return mockQueueEntries.filter(
    (entry) => entry.office_hours_id === sessionId && entry.status === 'waiting'
  ).length;
}

export default function SessionList() {
  const openSessions: OfficeHour[] = mockSessions.filter(
    (session) => session.status === 'open'
  );

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="font-display text-3xl text-ink">Open Sessions</h1>
      <p className="mt-2 text-ink-muted">
        Pick a session to join its queue.
      </p>

      {openSessions.length === 0 ? (
        <p className="mt-8 rounded-control bg-sunken p-4 text-ink-muted">
          No open sessions right now. Check back later.
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {openSessions.map((session) => (
            <article
              key={session.id}
              className="rounded-card border border-line bg-card p-5"
            >
              <h2 className="font-display text-xl text-ink">{session.course}</h2>

              {session.topic && (
                <p className="mt-1 text-ink-muted">{session.topic}</p>
              )}

              <p className="mt-3 text-sm text-ink-muted">
                {session.location}
              </p>
              <p className="text-sm text-ink-muted">
                {formatTimeRange(session.starts_at, session.ends_at)}
              </p>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-ink-muted">
                  {waitingCount(session.id)} in line
                </span>
                <button
                  type="button"
                  className="rounded-control bg-olive px-5 py-2.5 text-cream hover:opacity-90"
                >
                  Join line
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
