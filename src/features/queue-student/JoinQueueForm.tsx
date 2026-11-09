import { useState } from 'react';
import type { OfficeHour } from '../schedule/types';
import { mockSessions, mockQueueEntries } from './mockData';

const TOPIC_OPTIONS = [
  'Pointers',
  'Linked Lists',
  'Recursion',
  'Debugging',
  'Lab setup',
  'Other',
];

function waitingCount(sessionId: string): number {
  return mockQueueEntries.filter(
    (entry) => entry.office_hours_id === sessionId && entry.status === 'waiting'
  ).length;
}

export default function JoinQueueForm() {
  // Preview against the first open session; later this comes from the route.
  const session: OfficeHour =
    mockSessions.find((s) => s.status === 'open') ?? mockSessions[0];

  const [topic, setTopic] = useState(TOPIC_OPTIONS[0]);
  const [question, setQuestion] = useState('');
  const [joined, setJoined] = useState(false);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (question.trim() === '') return;
    setJoined(true);
  }

  const inLine = waitingCount(session.id);

  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-4">
      <div className="w-full max-w-md rounded-card border border-line bg-card p-6 shadow-sm sm:p-8">
        <h1 className="font-display text-3xl text-ink">Join the line</h1>

        <div className="mt-5 rounded-card bg-navy p-5 text-cream">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-2xl">{session.course}</h2>
            <span className="rounded-pill bg-open-bg px-3 py-1 text-xs font-medium text-open-fg">
              Open
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-on-dark-muted">
            {session.location}
            {session.topic ? ` · ${session.topic}` : ''}
          </p>
          <p className="mt-3 text-sm text-ink-on-dark-muted">
            <span className="font-semibold text-cream">{inLine}</span>{' '}
            {inLine === 1 ? 'person is' : 'people are'} in line now
          </p>
        </div>

        {joined ? (
          <div className="mt-6 rounded-control bg-open-bg p-5 text-open-fg">
            <p className="font-display text-lg">You're in line for {session.course}.</p>
            <p className="mt-1 text-sm">
              Keep this page open and your spot will update live.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                className="block text-sm font-semibold text-ink"
                htmlFor="topic"
              >
                What's it about?
              </label>
              <select
                id="topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1.5 w-full rounded-control border border-line-strong bg-field p-3 text-ink"
              >
                {TOPIC_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="block text-sm font-semibold text-ink"
                htmlFor="question"
              >
                Your question in one line
              </label>
              <input
                id="question"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Segfault when I delete my linked list"
                className="mt-1.5 w-full rounded-control border border-line-strong bg-field p-3 text-ink placeholder:text-ink-muted"
              />
              <p className="mt-1.5 text-sm text-ink-muted">
                Tutors see this, so they can group similar questions.
              </p>
            </div>

            <button
              type="submit"
              disabled={question.trim() === ''}
              className="w-full rounded-control bg-olive py-3 font-medium text-cream transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Join line
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
