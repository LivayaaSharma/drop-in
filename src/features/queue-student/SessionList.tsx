import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { OfficeHour } from '../schedule/types';
import {
  fetchOpenSessions,
  fetchWaitingCounts,
  subscribeOpenSessions,
} from './supabaseQueueService';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import SessionCard from './SessionCard';

export default function SessionList() {
  const [sessions, setSessions] = useState<OfficeHour[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Bump this to re-run the load (the "Try again" button).
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    // Load the open sessions and their waiting counts. Called once immediately
    // (so the list always loads), then again whenever the subscription reports a
    // change, so the list stays live as tutors open/close sessions and students
    // join or leave.
    async function refresh() {
      try {
        const open = await fetchOpenSessions();
        const waiting = await fetchWaitingCounts(open.map((s) => s.id));
        if (!active) return;
        setSessions(open);
        setCounts(waiting);
        setError(null);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Something went wrong.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void refresh();
    const stop = subscribeOpenSessions(() => void refresh());

    return () => {
      active = false;
      stop();
    };
  }, [reloadKey]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Open sessions"
        subtitle="Pick a session to join its queue."
      />

      {loading && <p className="text-ink-muted">Loading open sessions...</p>}

      {!loading && error && (
        <EmptyState
          title="Couldn't load sessions"
          message={error}
          action={
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="rounded-control bg-olive px-5 py-2.5 text-[15px] font-medium text-cream hover:bg-olive-dark"
            >
              Try again
            </button>
          }
        />
      )}

      {!loading && !error && sessions.length === 0 && (
        <EmptyState
          title="None open right now"
          message="Open sessions will appear here when a tutor starts office hours."
        />
      )}

      {!loading && !error && sessions.length > 0 && (
        <div className="stagger grid gap-4 lg:grid-cols-2">
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              inLine={counts[session.id] ?? 0}
              action={
                <Link
                  to={`/join?officeHoursId=${session.id}`}
                  className="rounded-control bg-olive px-5 py-2.5 text-[15px] font-medium text-cream transition-colors hover:bg-olive-dark"
                >
                  Join line
                </Link>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
