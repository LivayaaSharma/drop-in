import type { ReactNode } from 'react';

/*
  EmptyState — shown when a list has nothing in it (no open sessions, empty
  queue). A calm dashed panel so an empty screen still looks intentional.
*/

type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  message?: string;
  action?: ReactNode;
};

export default function EmptyState({
  icon,
  title,
  message,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-line-strong bg-card/40 px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-pill bg-ivory text-navy">
          {icon}
        </div>
      )}
      <p className="font-display text-xl text-ink">{title}</p>
      {message && <p className="mt-1 max-w-sm text-ink-muted">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
