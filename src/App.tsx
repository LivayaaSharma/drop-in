import { useEffect, useState, type ReactElement } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';

import AppShell from './components/AppShell';
import EmptyState from './components/ui/EmptyState';
import { useAuth } from './context/useAuth';

import TutorQueuePage from './features/queue-tutor/TutorQueuePage';
import LoginPage from './features/auth/LoginPage';
import SignupPage from './features/auth/SignupPage';
import LandingPage from './features/auth/LandingPage';
import SplashScreen from './features/auth/SplashScreen';
import SessionList from './features/queue-student/SessionList';
import JoinQueueForm from './features/queue-student/JoinQueueForm';
import WaitingView from './features/queue-student/WaitingView';
import SessionCard from './features/queue-student/SessionCard';
import {
  fetchOpenSessions,
  fetchWaitingCounts,
  subscribeOpenSessions,
} from './features/queue-student/supabaseQueueService';
import type { OfficeHour } from './features/schedule/types';

import SchedulePage from './features/schedule/SchedulePage';

// Home shows the office hours that are open right now, from Supabase, and keeps
// the list live as sessions open/close and students join or leave.
function DashboardPage() {
  const [sessions, setSessions] = useState<OfficeHour[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    async function refresh() {
      try {
        const open = await fetchOpenSessions();
        const waiting = await fetchWaitingCounts(open.map((s) => s.id));
        if (!active) return;
        setSessions(open);
        setCounts(waiting);
        setError(null);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Something went wrong.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void refresh();
    const stop = subscribeOpenSessions(() => void refresh());
    return () => {
      active = false;
      stop();
    };
  }, [reloadKey]);

  const totalWaiting = sessions.reduce(
    (sum, s) => sum + (counts[s.id] ?? 0),
    0,
  );

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="animate-fade-up overflow-hidden rounded-card bg-navy px-7 py-9 text-cream sm:px-10 sm:py-12">
        <p className="text-sm font-medium text-ink-on-dark-muted">
          {loading
            ? 'Loading...'
            : sessions.length > 0
              ? `${sessions.length} open now`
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

        {loading && (
          <p className="mt-5 text-ink-muted">Loading open sessions...</p>
        )}

        {!loading && error && (
          <div className="mt-5">
            <EmptyState
              title="Couldn't load sessions"
              message={error}
              action={
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="rounded-control bg-olive px-5 py-2.5 text-[15px] font-medium text-cream hover:bg-olive-dark"
                >
                  Try again
                </button>
              }
            />
          </div>
        )}

        {!loading && !error && sessions.length === 0 && (
          <div className="mt-5">
            <EmptyState
              title="None open right now"
              message="Open sessions will appear here when a tutor starts office hours."
            />
          </div>
        )}

        {!loading && !error && sessions.length > 0 && (
          <div className="stagger mt-5 grid gap-4 lg:grid-cols-2">
            {sessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                inLine={counts[session.id] ?? 0}
                action={
                  <Link
                    to={`/join?officeHoursId=${session.id}`}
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

// Guards a signed-in-only area. If the session is still restoring, show the
// splash; if there's no session, send the visitor to the landing page.
function RequireAuth({ children }: { children: ReactElement }) {
  const { session, loading } = useAuth();
  if (loading) return <SplashScreen />;
  if (!session) return <Navigate to="/" replace />;
  return children;
}

// Guards the public pages (landing, login, signup). A signed-in visitor is sent
// straight into the app instead of seeing them again.
function PublicOnly({ children }: { children: ReactElement }) {
  const { session, loading } = useAuth();
  if (loading) return <SplashScreen />;
  if (session) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { session, loading } = useAuth();

  // Brief branded intro on first load. For a returning (already signed-in) user
  // it plays before the dashboard; for a logged-out visitor it simply precedes
  // the landing page. It also covers the moment the session is being restored,
  // so a refresh never flashes the wrong screen.
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIntroDone(true), 1800);
    return () => clearTimeout(timer);
  }, []);

  if (loading || (session && !introDone)) return <SplashScreen />;

  return (
    <Routes>
      {/* Public pages render without the app shell */}
      <Route
        path="/"
        element={
          <PublicOnly>
            <LandingPage />
          </PublicOnly>
        }
      />
      <Route
        path="/login"
        element={
          <PublicOnly>
            <LoginPage />
          </PublicOnly>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicOnly>
            <SignupPage />
          </PublicOnly>
        }
      />

      {/* Signed-in pages share the nav + page frame */}
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/schedule" element={<SchedulePage />} />
        <Route path="/tutor" element={<TutorQueuePage />} />
        <Route path="/sessions" element={<SessionList />} />
        <Route path="/join" element={<JoinQueueForm />} />
        <Route path="/waiting" element={<WaitingView />} />
      </Route>

      {/* Anything unknown goes home, which then routes by auth state */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
