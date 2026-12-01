import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import QueueCard from './QueueCard';
import { fetchTutorQueue, updateTutorQueueStatus } from './queueService';
import type { TutorQueueEntry, QueueStatus } from './types';

import PageHeader from '../../components/ui/PageHeader';
import Badge from '../../components/ui/Badge';
import { supabase } from '../../lib/supabase';

// Temporary demo information until session details come from Supabase.
const hostingContext = {
  course: 'CS180',
  location: 'WCH 110',
  host: 'Priya Nathan',
};

export default function TutorQueuePage() {
  // Identify which office hours session the tutor is viewing.
  const [searchParams] = useSearchParams();
  const officeHoursId = searchParams.get('officeHoursId');

  // Store the queue and database request states.
  const [entries, setEntries] = useState<TutorQueueEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [pendingEntryId, setPendingEntryId] = useState<string | null>(null);

  // Prevent multiple tutor actions before React has re-rendered.
  const updateInProgress = useRef(false);

  // Task 4.3: Load queue entries when the session changes.
  useEffect(() => {
    if (!officeHoursId) {
      return;
    }

    let cancelled = false;

    async function loadQueue() {
      setLoading(true);
      setError(null);
      setUpdateError(null);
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

    // Ignore responses from a session that is no longer displayed.
    return () => {
      cancelled = true;
    };
  }, [officeHoursId]);

  // Task 4.5: Listen for database changes to the selected queue.
  useEffect(() => {
    if (!officeHoursId) {
      return;
    }

    let active = true;
    let refreshVersion = 0;

    // Fetch current records whenever a realtime event arrives.
    async function refreshQueue() {
      const version = ++refreshVersion;

      try {
        const queue = await fetchTutorQueue(officeHoursId!);

        // Ignore outdated responses from overlapping refresh requests.
        if (active && version === refreshVersion) {
          setEntries(queue);
          setUpdateError(null);
        }
      } catch (err) {
        if (active && version === refreshVersion) {
          setUpdateError(
            err instanceof Error
              ? err.message
              : 'Unable to refresh the tutor queue.',
          );
        }
      }
    }

    // Subscribe to inserts, updates, and deletes for this session.
    const channel = supabase
      .channel(`tutor-queue-${officeHoursId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue_entries',
          filter: `office_hours_id=eq.${officeHoursId}`,
        },
        () => {
          void refreshQueue();
        },
      )
      .subscribe((status) => {
        // Fetch again after connecting to catch missed events.
        if (status === 'SUBSCRIBED') {
          void refreshQueue();
        }
      });

    // Refresh when returning to an inactive browser tab.
    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        void refreshQueue();
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Remove listeners and ignore results when switching sessions.
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void supabase.removeChannel(channel);
    };
  }, [officeHoursId]);

  // Task 4.4: Save tutor actions before changing the displayed queue.
  async function updateStatus(id: string, newStatus: QueueStatus) {
    const entry = entries.find((student) => student.id === id);

    // Ignore invalid requests or simultaneous tutor actions.
    if (!entry || !officeHoursId || updateInProgress.current) return;

    updateInProgress.current = true;
    setPendingEntryId(id);
    setUpdateError(null);

    try {
      // Only update the record if its current status still matches.
      const updated = await updateTutorQueueStatus(id, entry.status, newStatus);

      if (!updated) {
        throw new Error(
          'The status was not updated. The entry may have changed or access may be denied.',
        );
      }

      // Read the confirmed queue state after Supabase saves the change.
      const refreshedQueue = await fetchTutorQueue(officeHoursId);
      setEntries(refreshedQueue);
    } catch (err) {
      setUpdateError(
        err instanceof Error
          ? err.message
          : 'Unable to update the student status.',
      );
    } finally {
      updateInProgress.current = false;
      setPendingEntryId(null);
    }
  }

  // Separate students currently being helped from waiting students.
  const helpingStudents = entries.filter((entry) => entry.status === 'helping');

  // Keep waiting students in arrival order, breaking ties using their IDs.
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

      {/* Temporary session information from the team's UI. */}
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

      {/* Display the queue only after the initial load succeeds. */}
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
            Queue updates automatically when students join or change status.
          </p>
        </>
      )}
    </main>
  );
}
