import { useState } from 'react';
import { mockQueue } from './mockQueue';
import QueueCard from './QueueCard';
import type { QueueEntry, QueueStatus } from './types';

export default function TutorQueuePage() {
  const [entries, setEntries] = useState<QueueEntry[]>(mockQueue);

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

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-3xl font-bold text-ink">Tutor Queue</h1>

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
          <p className="text-ink-muted">No students are currently waiting.</p>
        )}
      </section>
    </main>
  );
}
