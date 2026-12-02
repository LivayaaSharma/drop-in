import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';

import QueueCard from './QueueCard';
import {
  fetchTutorQueue,
  updateTutorQueueStatus,
  groupTutorStudents,
} from './queueService';
import type { TutorQueueEntry, QueueStatus } from './types';

import PageHeader from '../../components/ui/PageHeader';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';

type SessionDetails = {
  id: string;
  host_id: string;
  course: string;
  topic: string | null;
  location: string;
  status: string;
  hostName: string;
};

export default function TutorQueuePage() {
  const { profile } = useAuth();

  // Identify which office hours session the tutor is viewing.
  const [searchParams] = useSearchParams();
  const officeHoursId = searchParams.get('officeHoursId');

  // Load the real session and host for the page header.
  const [session, setSession] = useState<SessionDetails | null>(null);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    if (!officeHoursId) {
      setSession(null);
      setSessionError(null);
      return;
    }

    let active = true;

    async function loadSession() {
      setSessionLoading(true);
      setSession(null);
      setSessionError(null);

      try {
        const { data: officeHour, error: officeHourError } = await supabase
          .from('office_hours')
          .select('id, host_id, course, topic, location, status')
          .eq('id', officeHoursId!)
          .maybeSingle();

        if (officeHourError) throw officeHourError;
        if (!officeHour) throw new Error('Office hours session not found.');

        const { data: host, error: hostError } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', officeHour.host_id)
          .maybeSingle();

        if (hostError) throw hostError;

        if (active) {
          setSession({
            ...officeHour,
            hostName: host?.full_name ?? 'Unknown host',
          });
        }
      } catch (err) {
        if (active) {
          setSessionError(
            err instanceof Error ? err.message : 'Unable to load session details.',
          );
        }
      } finally {
        if (active) setSessionLoading(false);
      }
    }

    void loadSession();
    return () => { active = false; };
  }, [officeHoursId]);

  const isStaffHost =
    profile?.role === 'staff' &&
    profile.id === session?.host_id &&
    session?.id === officeHoursId;

  // Store the queue and database request states.
  const [entries, setEntries] = useState<TutorQueueEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [pendingEntryId, setPendingEntryId] = useState<string | null>(null);

  // Track selected students and grouping requests.
  const [selectedEntryIds, setSelectedEntryIds] = useState<string[]>([]);
  const [grouping, setGrouping] = useState(false);

  // Prevent overlapping tutor actions before React re-renders.
  const updateInProgress = useRef(false);

  // Task 4.3: Load queue entries when the session changes.
  useEffect(() => {
    if (!officeHoursId || !isStaffHost) return;

    let cancelled = false;

    async function loadQueue() {
      setLoading(true);
      setError(null);
      setUpdateError(null);
      setEntries([]);
      setSelectedEntryIds([]);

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

    // Ignore responses after leaving or changing sessions.
    return () => {
      cancelled = true;
    };
  }, [officeHoursId, isStaffHost]);

  // Task 4.5: Listen for changes to the selected queue.
  useEffect(() => {
    if (!officeHoursId || !isStaffHost) return;

    let active = true;
    let refreshVersion = 0;

    // Fetch updated queue records after a Realtime event.
    async function refreshQueue() {
      const version = ++refreshVersion;

      try {
        const queue = await fetchTutorQueue(officeHoursId!);

        // Ignore outdated responses from overlapping refreshes.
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

    // Subscribe to changes in this office hours session.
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

    // Remove listeners when leaving or changing sessions.
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void supabase.removeChannel(channel);
    };
  }, [officeHoursId, isStaffHost]);

  // Task 4.6: Select or deselect a student for grouping.
  function updateSelection(id: string, selected: boolean) {
    setSelectedEntryIds((previous) =>
      selected
        ? [...new Set([...previous, id])]
        : previous.filter((entryId) => entryId !== id),
    );
  }

  // Task 4.6: Assign a shared group ID to selected waiting students.
  async function groupSelectedStudents() {
    if (!officeHoursId || !isStaffHost || grouping || updateInProgress.current) return;

    // Only include students who are still waiting and ungrouped.
    const eligibleIds = selectedEntryIds.filter((id) =>
      entries.some(
        (entry) =>
          entry.id === id &&
          entry.status === 'waiting' &&
          entry.groupId === null,
      ),
    );

    if (eligibleIds.length < 2) {
      setUpdateError('Select at least two ungrouped waiting students.');
      return;
    }

    updateInProgress.current = true;
    setGrouping(true);
    setUpdateError(null);

    try {
      // Supabase checks permissions and groups all entries atomically.
      await groupTutorStudents(officeHoursId, eligibleIds);

      // Refresh after the database confirms the group.
      const refreshedQueue = await fetchTutorQueue(officeHoursId);
      setEntries(refreshedQueue);
      setSelectedEntryIds([]);
    } catch (err) {
      setUpdateError(
        err instanceof Error ? err.message : 'Unable to group students.',
      );
    } finally {
      updateInProgress.current = false;
      setGrouping(false);
    }
  }

  // Task 4.4: Save tutor actions before updating the displayed queue.
  async function updateStatus(id: string, newStatus: QueueStatus) {
    const entry = entries.find((student) => student.id === id);

    if (!entry || !officeHoursId || !isStaffHost || updateInProgress.current) return;

    updateInProgress.current = true;
    setPendingEntryId(id);
    setUpdateError(null);

    try {
      // Only update if the previous status still matches.
      const updated = await updateTutorQueueStatus(id, entry.status, newStatus);

      if (!updated) {
        throw new Error(
          'The status was not updated. The entry may have changed or access may be denied.',
        );
      }

      // Reload the confirmed database state.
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

  // Separate currently helping students from waiting students.
  const helpingStudents = entries.filter((entry) => entry.status === 'helping');

  // Keep waiting students in arrival order, using IDs to break ties.
  const waitingStudents = entries
    .filter((entry) => entry.status === 'waiting')
    .sort(
      (a, b) =>
        new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime() ||
        a.id.localeCompare(b.id),
    );

  // Give each unique group a readable number for the interface.
  const groupNumbers = new Map<string, number>();

  waitingStudents.forEach((student) => {
    if (student.groupId && !groupNumbers.has(student.groupId)) {
      groupNumbers.set(student.groupId, groupNumbers.size + 1);
    }
  });

  // Count only students still eligible for selection.
  const eligibleSelectedIds = selectedEntryIds.filter((id) =>
    waitingStudents.some(
      (student) => student.id === id && student.groupId === null,
    ),
  );

  if (!officeHoursId) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <PageHeader
          title="Tutor queue"
          subtitle="Select an open session from the weekly schedule to view its queue."
        />
        <Link to="/schedule" className="mt-4 inline-block text-olive underline">
          Go to weekly schedule
        </Link>
      </main>
    );
  }

  // Do not render queue information until the session and host are verified.
  // Staff members may only view queues for sessions they personally host.
  if (sessionError) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <PageHeader title="Tutor queue" subtitle="Unable to load this session." />
        <p role="alert" className="mt-4 text-red-600">{sessionError}</p>
        <Link to="/schedule" className="mt-4 inline-block text-olive underline">
          Back to weekly schedule
        </Link>
      </main>
    );
  }

  if (sessionLoading || !session || session.id !== officeHoursId) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <PageHeader title="Tutor queue" subtitle="Checking session access..." />
      </main>
    );
  }

  if (!isStaffHost) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <PageHeader
          title="Access denied"
          subtitle="Only the staff member hosting this session can view or manage its tutor queue."
        />
        <Link
          to={profile?.role === 'student' ? '/dashboard' : '/schedule'}
          className="mt-4 inline-block text-olive underline"
        >
          {profile?.role === 'student' ? 'Back to dashboard' : 'Back to weekly schedule'}
        </Link>
      </main>
    );
  }

  return (
    <main className="space-y-8">
      <PageHeader
        title="Tutor queue"
        subtitle={`${waitingStudents.length} waiting · ${helpingStudents.length} being helped`}
      />

      {/* This header is visible only to the verified staff host. */}
      {session && (
        <div className="rounded-card border border-line bg-sunken p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-lg text-ink">{session.course}</p>
              <p className="text-sm text-ink-muted">
                {session.location} · Hosted by {session.hostName}
              </p>
              {session.topic && (
                <p className="mt-1 text-sm text-ink-muted">{session.topic}</p>
              )}
              <p className="mt-1 text-xs text-ink-muted">
                Session status: {session.status}
              </p>
            </div>
            {isStaffHost && <Badge tone="active">You're hosting</Badge>}
          </div>
        </div>
      )}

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

      {/* Show entries only after the initial database request succeeds. */}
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
                    disabled={!isStaffHost || pendingEntryId !== null || grouping}
                    groupNumber={
                      student.groupId
                        ? groupNumbers.get(student.groupId)
                        : undefined
                    }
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

            {/* Select multiple waiting students for a shared group. */}
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <Button
                variant="accent"
                size="sm"
                disabled={
                  !isStaffHost ||
                  grouping ||
                  pendingEntryId !== null ||
                  eligibleSelectedIds.length < 2
                }
                onClick={() => void groupSelectedStudents()}
              >
                {grouping ? 'Grouping...' : 'Group Selected'}
              </Button>

              <span className="text-sm text-ink-muted">
                {eligibleSelectedIds.length} selected
              </span>
            </div>

            {waitingStudents.length > 0 ? (
              <div className="stagger space-y-4">
                {waitingStudents.map((student, index) => (
                  <QueueCard
                    key={student.id}
                    student={student}
                    position={index + 1}
                    onStatusChange={updateStatus}
                    disabled={!isStaffHost || pendingEntryId !== null || grouping}
                    selected={eligibleSelectedIds.includes(student.id)}
                    onSelectionChange={updateSelection}
                    groupNumber={
                      student.groupId
                        ? groupNumbers.get(student.groupId)
                        : undefined
                    }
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
