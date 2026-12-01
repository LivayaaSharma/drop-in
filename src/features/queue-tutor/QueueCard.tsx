// Types used to display students and update their queue statuses.
import type { TutorQueueEntry, QueueStatus } from './types';

// Shared UI components keep the tutor queue consistent with Drop-in's design.
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

interface QueueCardProps {
  student: TutorQueueEntry;
  position?: number;
  onStatusChange: (id: string, status: QueueStatus) => void;
}

// Map a status to its badge tone (colors come from the theme's status pairs).
// Assigns each queue status a badge color using the shared UI theme.
const statusTone: Record<
  QueueStatus,
  'pending' | 'active' | 'open' | 'problem'
> = {
  waiting: 'pending',
  helping: 'active',
  done: 'open',
  not_present: 'problem',
  left: 'problem',
};

export default function QueueCard({
  student,
  position,
  onStatusChange,
}: QueueCardProps) {
  const formattedStatus = student.status
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const isHelping = student.status === 'helping';

  return (
    <article
      className={`rounded-card border p-5 ${
        isHelping ? 'border-line-strong bg-helping-row' : 'border-line bg-card'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {position !== undefined && (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-pill bg-ivory text-sm font-semibold text-navy">
              {position}
            </span>
          )}
          <h3 className="font-display text-lg text-ink">
            {student.studentName}
          </h3>
        </div>
        <Badge tone={statusTone[student.status]}>{formattedStatus}</Badge>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge tone="topic">{student.topic}</Badge>
      </div>

      <p className="mt-2 break-words text-ink">{student.question}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant={isHelping ? 'quiet' : 'accent'}
          size="sm"
          disabled={isHelping}
          onClick={() => onStatusChange(student.id, 'helping')}
        >
          Helping
        </Button>

        <Button
          variant={isHelping ? 'accent' : 'quiet'}
          size="sm"
          onClick={() => onStatusChange(student.id, 'done')}
        >
          Done
        </Button>

        <Button
          variant="quiet"
          size="sm"
          onClick={() => onStatusChange(student.id, 'not_present')}
        >
          Not present
        </Button>
      </div>
    </article>
  );
}
