import { useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';

/*
  AppShell — the app chrome (top nav + page frame) that wraps the signed-in
  pages. Login / signup render outside this on purpose (no nav when logged out).

  This is presentation only. It does not know about real auth yet — the nav
  links are the app's main destinations. When Anthony wires real roles, the
  `links` list can be filtered by role; nothing else here needs to change.

  Layout: a sticky translucent nav, a centered content column (max width so
  text lines stay readable), and a quiet footer.
*/

type NavItem = { to: string; label: string };

const links: NavItem[] = [
  { to: '/dashboard', label: 'Home' },
  { to: '/sessions', label: 'Open sessions' },
  { to: '/tutor', label: 'Tutor queue' },
  { to: '/schedule', label: 'Schedule' },
];

function Wordmark() {
  return (
    <Link to="/dashboard" className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-control bg-navy text-cream">
        {/* speech-bubble mark: office hours = a conversation */}
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          <path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-4 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
        </svg>
      </span>
      <span className="font-display text-2xl text-ink">Drop-in</span>
    </Link>
  );
}

function navLinkClass(isActive: boolean): string {
  return [
    'relative rounded-control px-3 py-2 text-[15px] font-medium transition-colors',
    isActive ? 'text-ink' : 'text-ink-muted hover:text-ink',
    // active underline
    "after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-pill after:bg-olive after:transition-transform after:duration-200",
    isActive ? 'after:scale-x-100' : 'after:scale-x-0',
  ].join(' ');
}

export default function AppShell() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <header className="sticky top-0 z-20 border-b border-line bg-page/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
          <Wordmark />

          {/* desktop nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => navLinkClass(isActive)}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:block">
            <Link
              to="/login"
              className="rounded-control border border-line-strong px-4 py-2 text-[15px] font-medium text-ink transition-colors hover:bg-field"
            >
              Sign out
            </Link>
          </div>

          {/* mobile toggle */}
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-control border border-line-strong text-ink md:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>

        {/* mobile menu */}
        {open && (
          <nav className="border-t border-line px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {links.map((link) => {
                const isActive = location.pathname === link.to;
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={() => setOpen(false)}
                    className={`rounded-control px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-field text-ink'
                        : 'text-ink-muted hover:bg-field hover:text-ink'
                    }`}
                  >
                    {link.label}
                  </NavLink>
                );
              })}
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="mt-1 rounded-control border border-line-strong px-3 py-2.5 text-sm font-medium text-ink"
              >
                Sign out
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto w-full max-w-5xl px-4 py-5 text-sm text-ink-muted">
          Drop-in · CS180 Team 17
        </div>
      </footer>
    </div>
  );
}
