import Logo from '../../components/ui/Logo';

/*
  SplashScreen — a brief, branded intro shown on app load: while the session is
  being restored, and as a short intro for a returning (signed-in) user before
  the dashboard. Pure CSS animation, no dependencies. The logo sits on a light
  badge so the navy droplet reads against the navy background.
*/
export default function SplashScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy text-cream">
      <div className="relative flex h-28 w-28 items-center justify-center">
        {/* spinning accent ring (Canvas-style) */}
        <span
          className="absolute inset-0 rounded-full border-2 border-cream/15 border-t-camel animate-spin"
          style={{ animationDuration: '1.4s' }}
        />
        {/* logo badge */}
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-cream shadow-lg">
          <Logo className="h-11 w-11" />
        </span>
      </div>

      <h1 className="animate-fade-up mt-7 font-display text-4xl tracking-tight">
        Drop-in
      </h1>
      <p className="animate-fade-up mt-2 text-sm text-ink-on-dark-muted">
        Office hours scheduling and queue
      </p>
    </div>
  );
}
