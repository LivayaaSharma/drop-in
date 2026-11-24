/*
  Logo — the Drop-in droplet mark. One source of truth for the brand icon, so
  the nav, auth pages, and later decorative spots (404, empty states) all match
  the favicon. Colors come from theme tokens. Size it with className, e.g.
  <Logo className="h-8 w-8" /> or large for decor <Logo className="h-32 w-32" />.
*/

type LogoProps = {
  className?: string;
};

export default function Logo({ className = 'h-7 w-7' }: LogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      role="img"
      aria-label="Drop-in"
    >
      <path
        fill="var(--color-navy)"
        d="M16 3s-10 11-10 17a10 10 0 0 0 20 0C26 14 16 3 16 3Z"
      />
      <path
        fill="var(--color-cream)"
        d="M16 11s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Z"
      />
      <circle cx="16" cy="21.5" r="2.4" fill="var(--color-camel)" />
    </svg>
  );
}
