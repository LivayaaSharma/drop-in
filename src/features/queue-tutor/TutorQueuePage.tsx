import { useState } from 'react';
import { mockQueue } from './mockQueue';
import QueueCard from './QueueCard';
import type { QueueEntry, QueueStatus } from './types';
import PageHeader from '../../components/ui/PageHeader';
import Badge from '../../components/ui/Badge';

// Context for the session this tutor is running. Demo values for now; the real
// class/location and host name come from the signed-in tutor + the session
// they opened.
const hostingContext = {
  course: 'CS180',
  location: 'WCH 110',
  host: 'Priya Nathan',
};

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
    <div className="space-y-8">
      <PageHeader
        title="Tutor queue"
        subtitle={`${waitingStudents.length} waiting · ${helpingStudents.length} being helped`}
      />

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
              />
            ))}
          </div>
        ) : (
          <p className="rounded-card border border-dashed border-line-strong bg-card/40 px-5 py-6 text-ink-muted">
            No one is waiting.
          </p>
        )}
      </section>
    </div>
  );
}
