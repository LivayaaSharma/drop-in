import type { TutorQueueEntry, QueueStatus } from './types';

interface QueueCardProps {
  student: TutorQueueEntry;
  position?: number;
  onStatusChange: (id: string, status: QueueStatus) => void;
}

export default function QueueCard({
  student,
  position,
  onStatusChange,
}: QueueCardProps) {
  const formattedStatus = student.status
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  return (
    <article className="rounded-card border border-olive p-4">
      <h3 className="text-xl font-semibold text-ink">
        {position !== undefined && `#${position} - `}
        {student.studentName}
      </h3>

      <p className="mt-2 text-ink">
        <strong>Topic:</strong> {student.topic}
      </p>

      <p className="text-ink">
        <strong>Question:</strong> {student.question}
      </p>

      <p className="mt-2 text-ink">
        <strong>Status:</strong> {formattedStatus}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={student.status === 'helping'}
          onClick={() => onStatusChange(student.id, 'helping')}
          className="rounded-control bg-olive px-4 py-2 text-cream transition-all duration-200 hover:brightness-75 disabled:opacity-50"
        >
          Helping
        </button>

        <button
          type="button"
          onClick={() => onStatusChange(student.id, 'done')}
          className="rounded-control border border-olive px-4 py-2 text-ink transition-colors duration-200 hover:bg-olive hover:text-cream"
        >
          Done
        </button>

        <button
          type="button"
          onClick={() => onStatusChange(student.id, 'not_present')}
          className="rounded-control border border-olive px-4 py-2 text-ink transition-colors duration-200 hover:bg-olive hover:text-cream"
        >
          Not Present
        </button>
      </div>
    </article>
  );
}
