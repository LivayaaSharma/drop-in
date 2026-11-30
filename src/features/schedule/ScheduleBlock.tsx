import type { OfficeHour, OfficeHourStatus } from './types';

const statusStyles: Record<OfficeHourStatus, string> = {
  scheduled: 'bg-pending-bg text-pending-fg',
  open: 'bg-open-bg text-open-fg',
  closed: 'bg-neutral-bg text-neutral-fg',
  canceled: 'bg-problem-bg text-problem-fg',
};

const statusLabels: Record<OfficeHourStatus, string> = {
  scheduled: 'Scheduled',
  open: 'Open',
  closed: 'Closed',
  canceled: 'Canceled',
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

type Props = {
  block: OfficeHour;
};

export default function ScheduleBlock({ block }: Props) {
  return (
    <div className="rounded-card border border-line bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg text-ink">{block.course}</h3>
        <span
          className={`rounded-pill px-3 py-1 text-sm ${statusStyles[block.status]}`}
        >
          {statusLabels[block.status]}
        </span>
      </div>
      <p className="mt-1 text-ink">
        {formatTime(block.starts_at)} – {formatTime(block.ends_at)}
      </p>
      <p className="text-ink-muted">{block.location}</p>
      {block.topic && (
        <p className="mt-2 text-sm text-ink-muted">Topic: {block.topic}</p>
      )}
    </div>
  );
}
