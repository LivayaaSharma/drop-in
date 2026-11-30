import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ScheduleBlock from './ScheduleBlock'
import type { OfficeHour } from './types'

const block: OfficeHour = {
  id: '1',
  host_id: 'tutor-1',
  course: 'CS10B',
  location: 'WCH 110',
  starts_at: '2026-10-26T14:00:00',
  ends_at: '2026-10-26T15:00:00',
  status: 'canceled',
}

describe('ScheduleBlock', () => {
  it('shows the course, location, and status label', () => {
    render(<ScheduleBlock block={block} />)
    expect(screen.getByText('CS10B')).toBeInTheDocument()
    expect(screen.getByText('WCH 110')).toBeInTheDocument()
    expect(screen.getByText('Canceled')).toBeInTheDocument()
  })

  it('shows the topic only when there is one', () => {
    const { rerender } = render(<ScheduleBlock block={block} />)
    expect(screen.queryByText(/Topic:/)).not.toBeInTheDocument()

    rerender(<ScheduleBlock block={{ ...block, topic: 'Recursion' }} />)
    expect(screen.getByText('Topic: Recursion')).toBeInTheDocument()
  })
})