import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('../../context/useAuth', () => ({ useAuth: mocks.useAuth }))

import ScheduleBlock from './ScheduleBlock'
import type { OfficeHour } from './types'

const block: OfficeHour = {
  id: '1',
  host_id: 'staff-1',
  course: 'CS10B',
  location: 'WCH 110',
  starts_at: '2026-10-26T14:00:00',
  ends_at: '2026-10-26T15:00:00',
  status: 'canceled',
}

function renderBlock(b: OfficeHour) {
  mocks.useAuth.mockReturnValue({ profile: null })
  return render(
    <MemoryRouter>
      <ScheduleBlock block={b} />
    </MemoryRouter>,
  )
}

afterEach(cleanup)

describe('ScheduleBlock', () => {
  it('shows the course, location, and status label', () => {
    renderBlock(block)
    expect(screen.getByText('CS10B')).toBeInTheDocument()
    expect(screen.getByText('WCH 110')).toBeInTheDocument()
    expect(screen.getByText('Canceled')).toBeInTheDocument()
  })

  it('shows the topic only when there is one', () => {
    const { rerender } = renderBlock(block)
    expect(screen.queryByText(/Topic:/)).not.toBeInTheDocument()

    rerender(
      <MemoryRouter>
        <ScheduleBlock block={{ ...block, topic: 'Recursion' }} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Topic: Recursion')).toBeInTheDocument()
  })
})