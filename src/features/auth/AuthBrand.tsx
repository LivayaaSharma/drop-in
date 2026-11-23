/*
  AuthBrand — the logo + wordmark block at the top of the login / signup cards.
  Kept here (not the nav's Wordmark) because on auth pages it should not be a
  link back into the app. Presentation only.
*/

type AuthBrandProps = {
  subtitle: string;
};

export default function AuthBrand({ subtitle }: AuthBrandProps) {
  return (
    <div className="mb-8 flex flex-col items-center text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-control bg-navy text-cream">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
          <path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-4 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
        </svg>
      </span>
      <h1 className="mt-3 font-display text-3xl text-ink">Drop-in</h1>
      <p className="mt-2 text-ink-muted">{subtitle}</p>
    </div>
  );
}
