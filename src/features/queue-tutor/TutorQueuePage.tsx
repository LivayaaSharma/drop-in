import { useState } from 'react';
import { mockQueue } from './mockQueue';
import type { QueueEntry, QueueStatus } from './types';

export default function TutorQueuePage() {
  // Store student queue entries in React state
  const [entries, setEntries] = useState<QueueEntry[]>(mockQueue);

  // Update a specific student's status
  function updateStatus(id: string, status: QueueStatus) {
    setEntries((previousEntries) =>
      previousEntries.map((entry) =>
        entry.id === id ? { ...entry, status } : entry,
      ),
    );
  }

  const students = entries // Compares timestamps, placing earlier arrivals first.
    .filter((entry) => entry.status === 'waiting' || entry.status === 'helping')
    .sort(
      (a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime(),
    );

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-3xl font-bold">Tutor Queue</h1>

      <p className="mt-2 text-gray-600">
        {entries.filter((entry) => entry.status === 'waiting').length} students
        waiting
      </p>

      <div className="mt-6 space-y-4">
        {students.map((student, index) => (
          // Generates a React element for every student.
          <article
            key={student.id} // Helps React track individual queue entries.
            className="rounded-lg border p-4"
          >
            <h2 className="text-xl font-semibold">
              #{index + 1} - {student.studentName}
            </h2>

            <p className="mt-2 text-ink">
              <strong>Topic:</strong> {student.topic}
            </p>

            <p className="text-ink">
              <strong>Question:</strong> {student.question}
            </p>

            <p className="mt-2 text-ink">
              <strong>Status:</strong>{' '}
              {student.status
                .replaceAll('_', ' ')
                .replace(/\b\w/g, (letter) => letter.toUpperCase())}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={student.status === 'helping'}
                onClick={() => updateStatus(student.id, 'helping')}
                className="rounded-control bg-olive px-4 py-2 text-cream
                           transition-colors duration-200
                           hover:brightness-75
                           disabled:opacity-50"
              >
                Helping
              </button>

              <button
                type="button"
                onClick={() => updateStatus(student.id, 'done')}
                className="rounded-control border border-olive px-4 py-2 text-ink
                           transition-colors duration-200
                           hover:bg-olive hover:text-cream"
              >
                Done
              </button>

              <button
                type="button"
                onClick={() => updateStatus(student.id, 'not_present')}
                className="rounded-control border border-olive px-4 py-2 text-ink
                           transition-colors duration-200
                           hover:bg-olive hover:text-cream"
              >
                Not Present
              </button>
            </div>
          </article>
        ))}
      </div>

      {students.length === 0 && (
        <p className="mt-6 text-ink">No students currently in the queue.</p>
      )}
    </main>
  );
}
