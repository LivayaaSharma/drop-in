import { Routes, Route, Navigate, Link } from 'react-router-dom';

import AppShell from './components/AppShell';
import PageHeader from './components/ui/PageHeader';
import Badge from './components/ui/Badge';
import EmptyState from './components/ui/EmptyState';

import TutorQueuePage from './features/queue-tutor/TutorQueuePage';
import LoginPage from './features/auth/LoginPage';
import SignupPage from './features/auth/SignupPage';
import SessionList from './features/queue-student/SessionList'; //TEMP (Liv)
import WaitingView from './features/queue-student/WaitingView'; //TEMP (Liv)
import { mockSessions, mockQueueEntries } from './features/queue-student/mockData';

function formatTimeRange(startIso: string, endIso: string): string {
  const opts: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
  return `${new Date(startIso).toLocaleTimeString([], opts)} – ${new Date(
    endIso,
  ).toLocaleTimeString([], opts)}`;
}

function waitingCount(sessionId: string): number {
  return mockQueueEntries.filter(
    (e) => e.office_hours_id === sessionId && e.status === 'waiting',
  ).length;
}

// Home shows what's actually happening right now, pulled from mock data.
// Presentation only — read-only; Phase 3 splits this by role.
function DashboardPage() {
  const openSessions = mockSessions.filter((s) => s.status === 'open');
  const totalWaiting = openSessions.reduce(
    (sum, s) => sum + waitingCount(s.id),
    0,
  );

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="overflow-hidden rounded-card bg-navy px-7 py-9 text-cream sm:px-10 sm:py-12">
        <p className="text-sm font-medium text-ink-on-dark-muted">
          {openSessions.length > 0
            ? `${openSessions.length} open now`
            : 'None open now'}
        </p>
        <h1 className="mt-2 font-display text-4xl leading-[1.1] sm:text-5xl">
          Office hours
        </h1>
        <p className="mt-4 max-w-xl text-lg text-ink-on-dark-muted">
          Join an open session to get in line and see your position.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/sessions"
            className="rounded-control bg-cream px-6 py-3 font-medium text-navy transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
          >
            Open sessions
          </Link>
          <Link
            to="/schedule"
            className="rounded-control border border-navy-soft px-6 py-3 font-medium text-cream transition-colors hover:bg-navy-soft"
          >
            Weekly schedule
          </Link>
        </div>
      </section>

      {/* Open right now */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl text-ink sm:text-3xl">
            Open right now
          </h2>
          {totalWaiting > 0 && (
            <span className="text-sm text-ink-muted">
              {totalWaiting} student{totalWaiting === 1 ? '' : 's'} in line
            </span>
          )}
        </div>

        {openSessions.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="None open right now"
              message="Open sessions will appear here when a tutor starts office hours."
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {openSessions.map((session) => {
              const inLine = waitingCount(session.id);
              return (
                <Link key={session.id} to="/sessions" className="block">
                  <article className="flex h-full flex-col rounded-card border border-line bg-card p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_8px_24px_-14px_rgba(14,26,51,0.5)]">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-xl text-ink">
                        {session.course}
                      </h3>
                      <Badge tone="open" dot>
                        Open
                      </Badge>
                    </div>
                    {session.topic && (
                      <p className="mt-1 text-ink-muted">{session.topic}</p>
                    )}
                    <p className="mt-4 text-sm text-ink-muted">
                      {session.location}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {formatTimeRange(session.starts_at, session.ends_at)}
                    </p>
                    <div className="mt-5 flex items-center justify-between border-t border-divider pt-4">
                      <span className="text-sm font-medium text-ink">
                        {inLine === 0
                          ? 'No one waiting yet'
                          : `${inLine} in line`}
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-olive">
                        Join line
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

// Placeholder so the nav link works. Joseph owns the real weekly schedule
// (Area 2) — this is a visual stand-in until his page is merged.
function SchedulePage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Schedule" subtitle="Office hours for the week." />
      <EmptyState
        title="Not available yet"
        message="The weekly schedule will appear here."
        action={
          <Link
            to="/sessions"
            className="rounded-control bg-olive px-5 py-2.5 text-[15px] font-medium text-cream hover:bg-olive-dark"
          >
            Open sessions
          </Link>
        }
      />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Logged-out pages render without the app shell */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* Signed-in pages share the nav + page frame */}
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/schedule" element={<SchedulePage />} />
        <Route path="/tutor" element={<TutorQueuePage />} />
        <Route path="/sessions" element={<SessionList />} />{/* TEMP (Liv) */}
        <Route path="/waiting" element={<WaitingView />} />{/* TEMP (Liv) */}
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
