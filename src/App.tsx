import { Routes, Route, Navigate, Link } from 'react-router-dom';

import AppShell from './components/AppShell';
import PageHeader from './components/ui/PageHeader';
import EmptyState from './components/ui/EmptyState';

import TutorQueuePage from './features/queue-tutor/TutorQueuePage';
import LoginPage from './features/auth/LoginPage';
import SignupPage from './features/auth/SignupPage';
import SessionList from './features/queue-student/SessionList'; //TEMP (Liv)
import JoinQueueForm from './features/queue-student/JoinQueueForm'; //TEMP (Liv)
import WaitingView from './features/queue-student/WaitingView'; //TEMP (Liv)
import SessionCard from './features/queue-student/SessionCard';
import { mockSessions, mockQueueEntries } from './features/queue-student/mockData';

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
      <section className="animate-fade-up overflow-hidden rounded-card bg-navy px-7 py-9 text-cream sm:px-10 sm:py-12">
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
          <div className="stagger mt-5 grid gap-4 lg:grid-cols-2">
            {openSessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                inLine={waitingCount(session.id)}
                action={
                  <Link
                    to="/join"
                    className="rounded-control bg-olive px-5 py-2.5 text-[15px] font-medium text-cream transition-colors hover:bg-olive-dark"
                  >
                    Join line
                  </Link>
                }
              />
            ))}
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
        <Route path="/join" element={<JoinQueueForm />} />{/* TEMP (Liv) */}
        <Route path="/waiting" element={<WaitingView />} />{/* TEMP (Liv) */}
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
