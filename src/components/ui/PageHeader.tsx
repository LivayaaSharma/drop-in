import type { ReactNode } from 'react';

/*
  PageHeader — the title block at the top of a page's content.
  Keeps the display font + spacing consistent across every screen.
  `eyebrow` is the small label above the title; `actions` sits on the right
  (e.g. a primary button) and wraps under the title on narrow screens.
*/

type PageHeaderProps = {
  title: string;
  eyebrow?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
};

export default function PageHeader({
  title,
  eyebrow,
  subtitle,
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl text-ink sm:text-4xl">{title}</h1>
        {subtitle && (
          <p className="mt-2 max-w-xl text-ink-muted">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </header>
  );
}
