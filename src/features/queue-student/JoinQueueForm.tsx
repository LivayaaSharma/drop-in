import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { OfficeHour } from '../schedule/types';
import { mockSessions, mockQueueEntries, getHostName } from './mockData';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
// Reuses the shared utility for displaying office-hours times.
import { formatTimeRange } from './timeUtils';

// Standard discussion-topic buckets, same idea as Ed's categories. Class-specific
// topics (e.g. the session's own topic shown first) are planned for later — see
// docs-local/NOTES-future-work.md.
const TOPIC_OPTIONS = [
  'Homework',
  'Lab',
  'Exam review',
  'Concept question',
  'Other',
];

function waitingCount(sessionId: string): number {
  return mockQueueEntries.filter(
    (entry) => entry.office_hours_id === sessionId && entry.status === 'waiting',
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
    <div className="mx-auto max-w-md">
      <Link
        to="/sessions"
        className="inline-flex items-center gap-1 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M11 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Open sessions
      </Link>

      <div className="animate-fade-up mt-4 rounded-card border border-line bg-card p-6 shadow-sm sm:p-8">
        <h1 className="font-display text-3xl text-ink">Join the line</h1>

        {/* Session summary */}
        <div className="mt-5 rounded-card bg-navy p-5 text-cream">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-2xl">{session.course}</h2>
            <Badge tone="open">Open</Badge>
          </div>
          <p className="mt-1 text-sm text-ink-on-dark-muted">
            Hosted by {getHostName(session.host_id)}
          </p>
          <p className="mt-1 text-sm text-ink-on-dark-muted">
            {session.location}
            {session.topic ? ` · ${session.topic}` : ''}
          </p>
          <p className="mt-1 text-sm text-ink-on-dark-muted">
            {formatTimeRange(session.starts_at, session.ends_at)}
          </p>
          <p className="mt-3 text-sm text-ink-on-dark-muted">
            <span className="font-semibold text-cream">{inLine}</span>{' '}
            {inLine === 1 ? 'person' : 'people'} in line now
          </p>
        </div>

        {joined ? (
          <div className="mt-6">
            <div className="rounded-control bg-open-bg p-5 text-open-fg">
              <p className="font-display text-lg">
                You're in line for {session.course}.
              </p>
              <p className="mt-1 text-sm">
                Your spot updates live on the next page.
              </p>
            </div>
            <Link to="/waiting" className="mt-4 block">
              <Button full>See your place in line</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-ink" htmlFor="topic">
                Topic
              </label>
              <select
                id="topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1.5 w-full rounded-control border border-line-strong bg-field p-3 text-ink outline-none transition-colors focus:border-olive"
              >
                {TOPIC_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink" htmlFor="question">
                Your question in one line
              </label>
              <input
                id="question"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Segfault when I delete my linked list"
                className="mt-1.5 w-full rounded-control border border-line-strong bg-field p-3 text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-olive"
              />
              <p className="mt-1.5 text-sm text-ink-muted">
                Tutors see this, so they can group similar questions.
              </p>
            </div>

            <Button type="submit" full disabled={question.trim() === ''}>
              Join line
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
