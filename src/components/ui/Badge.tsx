import type { ReactNode } from 'react';

/*
  Badge — a small pill for status and topics.
  The theme defines status colors as background + text PAIRS (see index.css),
  so each tone here sets both together and nothing clashes.

  tones:
  - open     green    -> open session, done
  - pending  amber    -> scheduled, waiting, notices
  - active   navy     -> helping, "your turn", live
  - neutral  grey     -> closed, left
  - problem  red      -> canceled, not present, errors
  - topic    ivory    -> topic chips (neutral, not a status)
*/

type Tone = 'open' | 'pending' | 'active' | 'neutral' | 'problem' | 'topic';

const tones: Record<Tone, string> = {
  open: 'bg-open-bg text-open-fg',
  pending: 'bg-pending-bg text-pending-fg',
  active: 'bg-active-bg text-active-fg',
  neutral: 'bg-neutral-bg text-neutral-fg',
  problem: 'bg-problem-bg text-problem-fg',
  topic: 'bg-ivory text-ink',
};

type BadgeProps = {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
};

export default function Badge({
  tone = 'neutral',
  dot = false,
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-medium ${tones[tone]} ${className}`}
    >
      {dot && (
        <span className="h-1.5 w-1.5 rounded-pill bg-current opacity-80" />
      )}
      {children}
    </span>
  );
}
