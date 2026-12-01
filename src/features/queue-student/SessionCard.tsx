import type { ReactNode } from 'react';
import type { OfficeHour } from '../schedule/types';
import Badge from '../../components/ui/Badge';
import { getHostName } from './mockData';

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/*
  SessionCard — one open office-hours session.
  Used on the home page and the open-sessions list so both read the same way.
  Presentation only: it takes the session, how many are waiting, and an action
  slot (a button or link) that the parent decides.
*/

// Formats the session's start and end times for display.
function formatTimeRange(startIso: string, endIso: string): string {
  const opts: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
  return `${new Date(startIso).toLocaleTimeString([], opts)} – ${new Date(
    endIso,
  ).toLocaleTimeString([], opts)}`;
}

type SessionCardProps = {
  session: OfficeHour;
  inLine: number;
  action?: ReactNode;
};

export default function SessionCard({
  session,
  inLine,
  action,
}: SessionCardProps) {
  return (
    <article className="flex h-full flex-col rounded-card border border-line bg-card p-6 transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-[0_6px_20px_-14px_rgba(14,26,51,0.5)]">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-xl text-ink">{session.course}</h3>
        <Badge tone="open" dot>
          Open
        </Badge>
      </div>

      {session.topic && <p className="mt-1 text-ink-muted">{session.topic}</p>}

      <div className="mt-4 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-pill bg-ivory text-xs font-semibold text-navy">
          {initials(getHostName(session.host_id))}
        </span>
        <span className="text-sm text-ink-muted">
          Hosted by{' '}
          <span className="font-medium text-ink">
            {getHostName(session.host_id)}
          </span>
        </span>
      </div>

      <p className="mt-3 text-sm text-ink-muted">{session.location}</p>
      <p className="text-sm text-ink-muted">
        {formatTimeRange(session.starts_at, session.ends_at)}
      </p>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-divider pt-4">
        <span className="text-sm font-medium text-ink">
          {inLine === 0 ? 'No one waiting yet' : `${inLine} in line`}
        </span>
        {action}
      </div>
    </article>
  );
}
