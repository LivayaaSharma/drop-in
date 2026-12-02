import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { OfficeHour } from '../schedule/types';
import { useAuth } from '../../context/useAuth';
import { fetchSession, joinQueue } from './supabaseQueueService';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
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

function BackLink() {
  return (
    <Link
      to="/sessions"
      className="inline-flex items-center gap-1 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M19 12H5M11 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Open sessions
    </Link>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md">
      <BackLink />
      <div className="animate-fade-up mt-4 rounded-card border border-line bg-card p-6 shadow-sm sm:p-8">
        {children}
      </div>
    </div>
  );
}

export default function JoinQueueForm() {
  const [searchParams] = useSearchParams();
  const officeHoursId = searchParams.get('officeHoursId');
  const { user } = useAuth();
  const navigate = useNavigate();

  const [session, setSession] = useState<OfficeHour | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [topic, setTopic] = useState(TOPIC_OPTIONS[0]);
  const [question, setQuestion] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    if (!officeHoursId) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const found = await fetchSession(officeHoursId);
        if (active) setSession(found);
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Could not load the session.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [officeHoursId]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!officeHoursId || !user || question.trim() === '' || joining) return;

    setJoining(true);
    setJoinError(null);
    try {
      await joinQueue(officeHoursId, user.id, topic, question.trim());
      navigate('/waiting');
    } catch (err) {
      setJoinError(
        err instanceof Error ? err.message : "Couldn't join. Try again.",
      );
      setJoining(false);
    }
  }

  if (loading) {
    return (
      <Shell>
        <p className="text-ink-muted">Loading session...</p>
      </Shell>
    );
  }

  if (!officeHoursId) {
    return (
      <Shell>
        <h1 className="font-display text-2xl text-ink">Pick a session first</h1>
        <p className="mt-2 text-ink-muted">
          Choose an open session from the sessions page to join its line.
        </p>
      </Shell>
    );
  }

  if (loadError || !session) {
    return (
      <Shell>
        <h1 className="font-display text-2xl text-ink">Session not found</h1>
        <p className="mt-2 text-ink-muted">
          {loadError ?? 'This session may have ended. Head back and pick another.'}
        </p>
      </Shell>
    );
  }

  if (session.status !== 'open') {
    return (
      <Shell>
        <h1 className="font-display text-2xl text-ink">
          This session isn't open
        </h1>
        <p className="mt-2 text-ink-muted">
          You can only join a session while it's open. Check the sessions page
          for one that's open now.
        </p>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="font-display text-3xl text-ink">Join the line</h1>

      {/* Session summary */}
      <div className="mt-5 rounded-card bg-navy p-5 text-cream">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-2xl">{session.course}</h2>
          <Badge tone="open">Open</Badge>
        </div>
        <p className="mt-1 text-sm text-ink-on-dark-muted">
          {session.location}
          {session.topic ? ` · ${session.topic}` : ''}
        </p>
        <p className="mt-1 text-sm text-ink-on-dark-muted">
          {formatTimeRange(session.starts_at, session.ends_at)}
        </p>
      </div>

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

        {joinError && (
          <p role="alert" className="text-sm text-danger">
            {joinError}
          </p>
        )}

        <Button type="submit" full disabled={question.trim() === '' || joining}>
          {joining ? 'Joining...' : 'Join line'}
        </Button>
      </form>
    </Shell>
  );
}
