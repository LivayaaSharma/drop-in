import { Link } from 'react-router-dom';
import Logo from '../../components/ui/Logo';

/*
  LandingPage — the first screen a logged-out visitor sees. Branded welcome with
  the droplet mark and the two ways in (log in / create account). Rendered at "/"
  for signed-out users; signed-in users are redirected past it to the app.
*/
export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-page px-6 text-center">
      <div className="animate-fade-up flex flex-col items-center">
        <Logo className="h-20 w-20" />

        <h1 className="mt-6 font-display text-5xl text-ink sm:text-6xl">
          Drop-in
        </h1>

        <p className="mt-3 max-w-md text-lg text-ink-muted">
          An office hours scheduling and queue system. See which sessions are
          open, join the queue, and track your position in line.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/login"
            className="rounded-control bg-olive px-7 py-3 font-medium text-cream transition-transform duration-150 hover:scale-[1.02] hover:bg-olive-dark active:scale-[0.98]"
          >
            Log in
          </Link>
          <Link
            to="/signup"
            className="rounded-control border border-line-strong px-7 py-3 font-medium text-ink transition-colors hover:bg-field"
          >
            Create account
          </Link>
        </div>
      </div>

      <p className="mt-16 text-sm text-ink-muted">CS180 · Team 17</p>
    </div>
  );
}
