import ScheduleBlock from './ScheduleBlock'
import type { OfficeHour, OfficeHourStatus } from './types'

const dayNames = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]
const weekdays = [1, 2, 3, 4, 5]

type Props = {
  blocks: OfficeHour[]
  onStatusChange?: (id: string, status: OfficeHourStatus) => void
}

export default function WeeklySchedule({ blocks, onStatusChange }: Props) {
  return (
    <div className="grid gap-6 md:grid-cols-5">
      {weekdays.map((day) => {
        const dayBlocks = blocks
          .filter((b) => new Date(b.starts_at).getDay() === day)
          .sort((a, b) => a.starts_at.localeCompare(b.starts_at))

        return (
          <section key={day}>
            <h2 className="font-display text-xl text-ink">{dayNames[day]}</h2>
            <div className="mt-3 flex flex-col gap-3">
              {dayBlocks.length === 0 ? (
                <p className="text-sm text-ink-muted">No office hours</p>
              ) : (
                dayBlocks.map((b) => (
                  <ScheduleBlock
                    key={b.id}
                    block={b}
                    onStatusChange={onStatusChange}
                  />
                ))
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}