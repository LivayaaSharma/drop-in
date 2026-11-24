import Logo from '../../components/ui/Logo';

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
      <Logo className="h-12 w-12" />
      <h1 className="mt-3 font-display text-3xl text-ink">Drop-in</h1>
      <p className="mt-2 text-ink-muted">{subtitle}</p>
    </div>
  );
}
