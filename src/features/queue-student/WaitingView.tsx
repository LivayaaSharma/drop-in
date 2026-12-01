import { useEffect, useState } from 'react';
import type { QueueEntry } from './types';
import { FakeQueueService } from './queueService';
import { getPosition, peopleAhead, waitingForSession } from './queueRules';
import { CURRENT_STUDENT_ID, mockSessions, getHostName } from './mockData';

// One shared fake service instance. Later this becomes the real
// SupabaseQueueService, injected instead of created here.
const queue = new FakeQueueService();

// Hardcoded for the preview; later this comes from the route (/sessions/:id).
const SESSION_ID = 'oh-1001';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function WaitingView() {
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  // Subscribe to this session's queue while the page is open; unsubscribe on
  // close. The callback fires once immediately and on every change after.
  useEffect(() => {
    const stop = queue.watchQueue(SESSION_ID, setEntries);
    return stop;
  }, []);

  const session = mockSessions.find((s) => s.id === SESSION_ID);
  const myEntry = entries.find(
    (entry) =>
      entry.student_id === CURRENT_STUDENT_ID && entry.status === 'waiting'
  );

  async function saveEdit() {
    if (!myEntry || draft.trim() === '') return;
    await queue.editQuestion(myEntry.id, draft.trim());
    setEditing(false);
  }

  async function leave() {
    if (!myEntry) return;
    await queue.leave(myEntry.id);
  }

  if (!myEntry) {
    return (
      <main className="mx-auto max-w-md">
        <div className="w-full rounded-card border border-line bg-card p-8 text-center">
          <p className="font-display text-xl text-ink">You left the line.</p>
          <p className="mt-2 text-ink-muted">
            You can join again from the open sessions page.
          </p>
        </div>
      </main>
    );
  }

  const position = getPosition(entries, myEntry.id);
  const ahead = peopleAhead(entries, myEntry.id);
  const waiting = waitingForSession(entries, SESSION_ID);

  return (
    <main className="mx-auto max-w-md">
      <div className="animate-fade-up w-full rounded-card border border-line bg-card p-6 shadow-sm sm:p-8">
        {/* Session header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl text-ink">
              {session?.course}
            </h1>
            <p className="text-sm text-ink-muted">
              {session?.location}
              {session ? ` · until ${formatTime(session.ends_at)}` : ''}
            </p>
            {session && (
              <p className="text-sm text-ink-muted">
                Hosted by {getHostName(session.host_id)}
              </p>
            )}
          </div>
          <span className="rounded-pill bg-open-bg px-3 py-1 text-xs font-medium text-open-fg">
            Live
          </span>
        </div>

        {/* Position card */}
        <div className="mt-5 rounded-card bg-navy p-6 text-center text-cream">
          <p className="text-sm text-ink-on-dark-muted">You're</p>
          <p className="font-display text-6xl leading-tight">#{position}</p>
          <p className="text-sm text-ink-on-dark-muted">in line</p>

          <div className="mt-4 flex justify-center gap-1.5">
            {waiting.map((entry) => (
              <span
                key={entry.id}
                className={`h-1.5 w-6 rounded-pill ${
                  entry.id === myEntry.id ? 'bg-camel' : 'bg-navy-soft'
                }`}
              />
            ))}
          </div>
          <p className="mt-3 text-sm text-ink-on-dark-muted">
            {ahead === 0
              ? "You're next"
              : `${ahead} ${ahead === 1 ? 'person' : 'people'} ahead of you`}
          </p>
        </div>

        <p className="mt-4 rounded-control bg-pending-bg p-3 text-sm text-pending-fg">
          Keep this page open. Your spot updates live as the line moves.
        </p>

        {/* Your question */}
        <div className="mt-4 rounded-card bg-sunken p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">Your question</span>
            <span className="rounded-pill bg-ivory px-3 py-1 text-xs text-ink">
              {myEntry.topic}
            </span>
          </div>

          {editing ? (
            <div className="mt-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="w-full rounded-control border border-line-strong bg-field p-2 text-ink"
              />
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={saveEdit}
                  className="rounded-control bg-olive px-4 py-2 text-sm text-cream hover:opacity-90"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-control border border-line-strong px-4 py-2 text-sm text-ink hover:bg-field"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-1 break-words text-ink">{myEntry.question}</p>
          )}
        </div>

        {/* Actions */}
        {!editing && (
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => {
                setDraft(myEntry.question);
                setEditing(true);
              }}
              className="flex-1 rounded-control border border-line-strong py-2.5 text-ink hover:bg-field"
            >
              Edit question
            </button>
            <button
              type="button"
              onClick={leave}
              className="flex-1 rounded-control border border-danger-border py-2.5 text-danger hover:bg-problem-bg"
            >
              Leave line
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
