import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import QueueCard from './QueueCard';
import { fetchTutorQueue } from './queueService';
import type { TutorQueueEntry, QueueStatus } from './types';

export default function TutorQueuePage() {
  const [searchParams] = useSearchParams();
  const officeHoursId = searchParams.get('officeHoursId');

  const [entries, setEntries] = useState<TutorQueueEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

    return () => {
      cancelled = true;
    };
  }, [officeHoursId]);

  function updateStatus(id: string, status: QueueStatus) {
    setEntries((previousEntries) =>
      previousEntries.map((entry) =>
        entry.id === id ? { ...entry, status } : entry,
      ),
    );
  }

  const helpingStudents = entries.filter((entry) => entry.status === 'helping');

  const waitingStudents = entries
    .filter((entry) => entry.status === 'waiting')
    .sort(
      (a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime(),
    );

  if (!officeHoursId) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <h1 className="text-3xl font-bold text-ink">Tutor Queue</h1>
        <p className="mt-4 text-ink-muted">
          Select an office hours session to view its queue.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-3xl font-bold text-ink">Tutor Queue</h1>

      {loading && (
        <p className="mt-4 text-ink-muted">Loading student queue...</p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-red-600">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <p className="mt-2 text-ink-muted">
            {waitingStudents.length} students waiting
          </p>

          <section className="mt-8">
            <h2 className="mb-4 text-2xl font-semibold text-ink">
              Currently Helping ({helpingStudents.length})
            </h2>

            {helpingStudents.length > 0 ? (
              <div className="space-y-4">
                {helpingStudents.map((student) => (
                  <QueueCard
                    key={student.id}
                    student={student}
                    onStatusChange={updateStatus}
                  />
                ))}
              </div>
            ) : (
              <p className="text-ink-muted">
                No students are currently being helped.
              </p>
            )}
          </section>

          <section className="mt-8">
            <h2 className="mb-4 text-2xl font-semibold text-ink">
              Waiting Queue ({waitingStudents.length})
            </h2>

            {waitingStudents.length > 0 ? (
              <div className="space-y-4">
                {waitingStudents.map((student, index) => (
                  <QueueCard
                    key={student.id}
                    student={student}
                    position={index + 1}
                    onStatusChange={updateStatus}
                  />
                ))}
              </div>
            ) : (
              <p className="text-ink-muted">
                No students are currently waiting.
              </p>
            )}
          </section>

          <p className="mt-8 text-sm text-ink-muted">
            Status changes are temporary until database updates are implemented
            in Task 4.4.
          </p>
        </>
      )}
    </main>
  );
}
