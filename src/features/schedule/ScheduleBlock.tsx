import { Link } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import type { OfficeHour, OfficeHourStatus } from './types'

const statusStyles: Record<OfficeHourStatus, string> = {
  scheduled: 'bg-pending-bg text-pending-fg',
  open: 'bg-open-bg text-open-fg',
  closed: 'bg-neutral-bg text-neutral-fg',
  canceled: 'bg-problem-bg text-problem-fg',
}

const statusLabels: Record<OfficeHourStatus, string> = {
  scheduled: 'Scheduled',
  open: 'Open',
  closed: 'Closed',
  canceled: 'Canceled',
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

type Props = {
  block: OfficeHour
  onStatusChange?: (id: string, status: OfficeHourStatus) => void
}

const buttonClass =
  'rounded-control border border-line-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-field'

export default function ScheduleBlock({ block, onStatusChange }: Props) {
  const { profile } = useAuth()
  const isStaffHost = profile?.role === 'staff' && profile.id === block.host_id
  const canManage = isStaffHost && Boolean(onStatusChange)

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

      {canManage && onStatusChange && block.status === 'scheduled' && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className="rounded-control bg-olive px-3 py-1.5 text-sm font-medium text-cream hover:bg-olive-dark"
            onClick={() => onStatusChange(block.id, 'open')}
          >
            Open session
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => onStatusChange(block.id, 'canceled')}
          >
            Cancel
          </button>
        </div>
      )}
      {canManage && onStatusChange && block.status === 'open' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            to={`/tutor?officeHoursId=${encodeURIComponent(block.id)}`}
            className="rounded-control bg-olive px-3 py-1.5 text-sm font-medium text-cream hover:bg-olive-dark"
          >
            View tutor queue
          </Link>
          <button
            type="button"
            className={buttonClass}
            onClick={() => onStatusChange(block.id, 'closed')}
          >
            Close session
          </button>
        </div>
      )}
    </div>
  )
}
