import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import QueueCard from './QueueCard';
// Reads the queue and saves tutor status changes to Supabase.
import { fetchTutorQueue, updateTutorQueueStatus } from './queueService';
import type { TutorQueueEntry, QueueStatus } from './types';

import PageHeader from '../../components/ui/PageHeader';
import Badge from '../../components/ui/Badge';

// Temporary demo information until session details are fetched from Supabase.
const hostingContext = {
  course: 'CS180',
  location: 'WCH 110',
  host: 'Priya Nathan',
};

export default function TutorQueuePage() {
  // Identify the office hours session from the page URL.
  const [searchParams] = useSearchParams();
  const officeHoursId = searchParams.get('officeHoursId');

  // Store the queue, loading state, and potential database errors.
  const [entries, setEntries] = useState<TutorQueueEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Keeps status-update errors separate from initial loading errors.
  const [updateError, setUpdateError] = useState<string | null>(null);
  // Tracks which student's status is currently being saved.
  const [pendingEntryId, setPendingEntryId] = useState<string | null>(null);

  // Load real queue entries whenever the selected session changes.
  useEffect(() => {
    if (!officeHoursId) {
      return;
    }

    let cancelled = false;

    async function loadQueue() {
      setLoading(true);
      setError(null);
      setEntries([]);

      try {
        const queue = await fetchTutorQueue(officeHoursId!);

        if (!cancelled) {
          setEntries(queue);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load the tutor queue.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadQueue();

    // Prevent state updates if the component unmounts.
    return () => {
      cancelled = true;
    };
  }, [officeHoursId]);

  // Saves a tutor action to Supabase before refreshing the queue.
  async function updateStatus(id: string, newStatus: QueueStatus) {
    const entry = entries.find((student) => student.id === id);

    // Ignore missing entries or requests while another update is running.
    if (!entry || !officeHoursId || pendingEntryId !== null) return;

    setUpdateError(null);
    setPendingEntryId(id);

    try {
      // Only update when the student's previous status still matches.
      const updated = await updateTutorQueueStatus(id, entry.status, newStatus);

      if (!updated) {
        throw new Error(
          'The status was not updated. The entry may have changed or access may be denied.',
        );
      }

      // Reload the queue after Supabase confirms the change.
      const refreshedQueue = await fetchTutorQueue(officeHoursId);
      setEntries(refreshedQueue);
    } catch (err) {
      setUpdateError(
        err instanceof Error
          ? err.message
          : 'Unable to update the student status.',
      );
    } finally {
      // Re-enable the buttons after the request finishes.
      setPendingEntryId(null);
    }
  }

  // Separate students being helped from those still waiting.
  const helpingStudents = entries.filter((entry) => entry.status === 'helping');

  // Keep the waiting queue in first-come, first-served order.
  const waitingStudents = entries
    .filter((entry) => entry.status === 'waiting')
    .sort(
      (a, b) =>
        new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime() ||
        a.id.localeCompare(b.id),
    );

  if (!officeHoursId) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <PageHeader
          title="Tutor queue"
          subtitle="Select an office hours session to view its queue."
        />
      </main>
    );
  }

  return (
    <main className="space-y-8">
      <PageHeader
        title="Tutor queue"
        subtitle={`${waitingStudents.length} waiting · ${helpingStudents.length} being helped`}
      />

      {/* Temporary hosting information from the team's updated UI. */}
      <div className="rounded-card border border-line bg-sunken p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg text-ink">
              {hostingContext.course}
            </p>
            <p className="text-sm text-ink-muted">
              {hostingContext.location} · Hosted by {hostingContext.host}
            </p>
          </div>
          <Badge tone="active">You're hosting</Badge>
        </div>
      </div>

      {loading && <p className="text-ink-muted">Loading student queue...</p>}

      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}

      {updateError && (
        <p role="alert" className="text-red-600">
          {updateError}
        </p>
      )}

      {/* Only display queue records after a successful database request. */}
      {!loading && !error && (
        <>
          <section>
            <h2 className="mb-4 font-display text-2xl text-ink">
              Currently helping ({helpingStudents.length})
            </h2>

            {helpingStudents.length > 0 ? (
              <div className="stagger space-y-4">
                {helpingStudents.map((student) => (
                  <QueueCard
                    key={student.id}
                    student={student}
                    onStatusChange={updateStatus}
                    disabled={pendingEntryId !== null}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-card border border-dashed border-line-strong bg-card/40 px-5 py-6 text-ink-muted">
                No one is being helped right now.
              </p>
            )}
          </section>

          <section>
            <h2 className="mb-4 font-display text-2xl text-ink">
              Waiting ({waitingStudents.length})
            </h2>

            {waitingStudents.length > 0 ? (
              <div className="stagger space-y-4">
                {waitingStudents.map((student, index) => (
                  <QueueCard
                    key={student.id}
                    student={student}
                    position={index + 1}
                    onStatusChange={updateStatus}
                    disabled={pendingEntryId !== null}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-card border border-dashed border-line-strong bg-card/40 px-5 py-6 text-ink-muted">
                No one is waiting.
              </p>
            )}
          </section>

          <p className="text-sm text-ink-muted">
            Tutor status changes are saved to Supabase.
          </p>
        </>
      )}
    </main>
  );
}
