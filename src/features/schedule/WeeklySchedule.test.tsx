import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import WeeklySchedule from './WeeklySchedule'
import type { OfficeHour } from './types'

function makeBlock(id: string, course: string, startsAt: string): OfficeHour {
  return {
    id,
    host_id: 'tutor-1',
    course,
    location: 'WCH 110',
    starts_at: startsAt,
    ends_at: startsAt,
    status: 'scheduled',
  }
}

describe('WeeklySchedule', () => {
  it('puts a block under the correct weekday', () => {
    render(<WeeklySchedule blocks={[makeBlock('1', 'CS10B', '2026-10-27T10:00:00')]} />)
    const tuesday = screen.getByText('Tuesday').closest('section')!
    expect(within(tuesday).getByText('CS10B')).toBeInTheDocument()
  })

  it('sorts a day by start time', () => {
    const blocks = [
      makeBlock('1', 'LATE', '2026-10-26T16:00:00'),
      makeBlock('2', 'EARLY', '2026-10-26T09:00:00'),
    ]
    render(<WeeklySchedule blocks={blocks} />)
    const monday = screen.getByText('Monday').closest('section')!
    const courses = within(monday).getAllByRole('heading', { level: 3 })
    expect(courses.map((h) => h.textContent)).toEqual(['EARLY', 'LATE'])
  })

  it('shows a message for days with no office hours', () => {
    render(<WeeklySchedule blocks={[]} />)
    expect(screen.getAllByText('No office hours')).toHaveLength(5)
  })
})