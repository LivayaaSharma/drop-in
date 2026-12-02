import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { QueueEntry } from './types';
import type { OfficeHour } from '../schedule/types';
import { useAuth } from '../../context/useAuth';
import { getPosition, peopleAhead, waitingForSession } from './queueRules';
import {
  fetchMyActiveEntry,
  fetchSession,
  watchSessionEntries,
  watchSessionRow,
  editQuestion,
  leaveQueue,
} from './supabaseQueueService';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

// A small centered card, reused by the loading / terminal states.
function Centered({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-md">
      <div className="w-full rounded-card border border-line bg-card p-8 text-center">
        {children}
      </div>
    </main>
  );
}

function BackToSessions() {
  return (
    <Link
      to="/sessions"
      className="mt-4 inline-block rounded-control bg-olive px-5 py-2.5 text-[15px] font-medium text-cream hover:bg-olive-dark"
    >
      Back to sessions
    </Link>
  );
}

export default function WaitingView() {
  const { user } = useAuth();

  const [myEntryId, setMyEntryId] = useState<string | null>(null);
  const [officeHoursId, setOfficeHoursId] = useState<string | null>(null);
  const [session, setSession] = useState<OfficeHour | null>(null);
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  // On load, ask the database for my active entry (spec 7.1). Never trust the
  // browser, so a refresh never loses my spot.
  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const mine = await fetchMyActiveEntry(user.id);
        if (!active) return;
        if (mine) {
          setMyEntryId(mine.id);
          setOfficeHoursId(mine.office_hours_id);
          setSession(await fetchSession(mine.office_hours_id));
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load your place in line.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  // Subscribe to the session's queue for live position updates.
  useEffect(() => {
    if (!officeHoursId) return;
    const stop = watchSessionEntries(officeHoursId, setEntries, setError);
    return stop;
  }, [officeHoursId]);

  // Subscribe to the session's own row, so a tutor closing or canceling the
  // session reaches this screen live, without needing a refresh (spec 6.2).
  useEffect(() => {
    if (!officeHoursId) return;
    const stop = watchSessionRow(officeHoursId, setSession);
    return stop;
  }, [officeHoursId]);

  const myEntry = myEntryId
    ? (entries.find((e) => e.id === myEntryId) ?? null)
    : null;

  async function saveEdit() {
    if (!myEntry || draft.trim() === '') return;
    setActionError(null);
    try {
      const ok = await editQuestion(myEntry.id, draft.trim());
      if (!ok) setActionError('A tutor already started helping you.');
      setEditing(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Couldn't save your edit.",
      );
    }
  }

  async function leave() {
    if (!myEntry) return;
    setActionError(null);
    try {
      await leaveQueue(myEntry.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Couldn't leave the line.",
      );
    }
  }

  if (loading) {
    return (
      <Centered>
        <p className="text-ink-muted">Finding your place in line...</p>
      </Centered>
    );
  }

  if (error && !myEntry) {
    return (
      <Centered>
        <p className="font-display text-xl text-ink">Something went wrong</p>
        <p className="mt-2 text-ink-muted">{error}</p>
        <BackToSessions />
      </Centered>
    );
  }

  // No active entry: not in a line (or already finished/left before this load).
  if (!myEntryId) {
    return (
      <Centered>
        <p className="font-display text-xl text-ink">You're not in a line.</p>
        <p className="mt-2 text-ink-muted">
          Join an open session to get in line and see your position.
        </p>
        <BackToSessions />
      </Centered>
    );
  }

  // Entry id known, but the live list hasn't arrived yet.
  if (!myEntry) {
    return (
      <Centered>
        <p className="text-ink-muted">Loading your place in line...</p>
      </Centered>
    );
  }

  // Canceled session is terminal no matter what my entry status is. We check the
  // session here (not just the 'left' status) so this is correct the moment the
  // session is canceled live, even if the database hasn't flipped my entry to
  // 'left' yet (that cascade is a separate DB task).
  if (session?.status === 'canceled') {
    return (
      <Centered>
        <p className="font-display text-xl text-ink">This session was canceled.</p>
        <p className="mt-2 text-ink-muted">
          You can join again from the open sessions page.
        </p>
        <BackToSessions />
      </Centered>
    );
  }

  // Terminal / non-waiting states (spec 7.2).
  if (myEntry.status === 'helping') {
    return (
      <Centered>
        <p className="font-display text-2xl text-ink">A tutor is helping you now</p>
        <p className="mt-2 text-ink-muted">Head to {session?.location ?? 'the location'}.</p>
      </Centered>
    );
  }

  if (myEntry.status === 'done') {
    return (
      <Centered>
        <p className="font-display text-2xl text-ink">You're all set 🎉</p>
        <p className="mt-2 text-ink-muted">Thanks for coming to office hours.</p>
        <BackToSessions />
      </Centered>
    );
  }

  if (myEntry.status === 'not_present') {
    return (
      <Centered>
        <p className="font-display text-2xl text-ink">You were marked not present</p>
        <p className="mt-2 text-ink-muted">
          You missed your turn. You can join again if the session is still open.
        </p>
        <BackToSessions />
      </Centered>
    );
  }

  if (myEntry.status === 'left') {
    return (
      <Centered>
        <p className="font-display text-xl text-ink">
          {String(session?.status) === 'canceled'
            ? 'This session was canceled.'
            : 'You left the line.'}
        </p>
        <p className="mt-2 text-ink-muted">
          You can join again from the open sessions page.
        </p>
        <BackToSessions />
      </Centered>
    );
  }

  // Waiting: show the live position card.
  const position = getPosition(entries, myEntry.id);
  const ahead = peopleAhead(entries, myEntry.id);
  const waiting = waitingForSession(entries, myEntry.office_hours_id);

  return (
    <main className="mx-auto max-w-md">
      <div className="animate-fade-up w-full rounded-card border border-line bg-card p-6 shadow-sm sm:p-8">
        {/* Session header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl text-ink">{session?.course}</h1>
            <p className="text-sm text-ink-muted">
              {session?.location}
              {session ? ` · until ${formatTime(session.ends_at)}` : ''}
            </p>
          </div>
          <span className="rounded-pill bg-open-bg px-3 py-1 text-xs font-medium text-open-fg">
            Live
          </span>
        </div>

        {session?.status === 'closed' && (
          <p className="mt-3 rounded-control bg-pending-bg p-3 text-sm text-pending-fg">
            This session is closed to new students. You keep your spot until the
            tutor reaches you.
          </p>
        )}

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

        {actionError && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {actionError}
          </p>
        )}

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
