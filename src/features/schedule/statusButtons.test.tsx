import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('../../context/useAuth', () => ({ useAuth: mocks.useAuth }))

import ScheduleBlock from './ScheduleBlock'
import WeeklySchedule from './WeeklySchedule'
import type { OfficeHour, OfficeHourStatus } from './types'

function makeBlock(status: OfficeHourStatus): OfficeHour {
  return {
    id: 'b1',
    host_id: 'staff-1',
    course: 'CS10B',
    location: 'WCH 110',
    starts_at: '2026-10-26T14:00:00',
    ends_at: '2026-10-26T15:00:00',
    status,
  }
}

function loginAs(role: 'staff' | 'student', id: string) {
  mocks.useAuth.mockReturnValue({ profile: { id, role } })
}

function renderBlock(
  block: OfficeHour,
  onStatusChange?: (id: string, status: OfficeHourStatus) => void,
) {
  return render(
    <MemoryRouter>
      <ScheduleBlock block={block} onStatusChange={onStatusChange} />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  loginAs('staff', 'staff-1')
})

afterEach(cleanup)

describe('ScheduleBlock status buttons', () => {
  it('shows no buttons when no handler is passed', () => {
    renderBlock(makeBlock('scheduled'))
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('lets the host open a scheduled session', () => {
    const onStatusChange = vi.fn()
    renderBlock(makeBlock('scheduled'), onStatusChange)
    fireEvent.click(screen.getByRole('button', { name: /open session/i }))
    expect(onStatusChange).toHaveBeenCalledWith('b1', 'open')
  })

  it('lets the host cancel a scheduled session', () => {
    const onStatusChange = vi.fn()
    renderBlock(makeBlock('scheduled'), onStatusChange)
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }))
    expect(onStatusChange).toHaveBeenCalledWith('b1', 'canceled')
  })

  it('lets the host close an open session and shows a link to the queue', () => {
    const onStatusChange = vi.fn()
    renderBlock(makeBlock('open'), onStatusChange)

    expect(
      screen.queryByRole('button', { name: /open session/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /view tutor queue/i }),
    ).toHaveAttribute('href', '/tutor?officeHoursId=b1')

    fireEvent.click(screen.getByRole('button', { name: /close session/i }))
    expect(onStatusChange).toHaveBeenCalledWith('b1', 'closed')
  })

  it.each(['closed', 'canceled'] as const)(
    'shows no buttons for a %s session',
    (status) => {
      renderBlock(makeBlock(status), vi.fn())
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    },
  )

  it('shows no buttons to a different staff member', () => {
    loginAs('staff', 'staff-2')
    renderBlock(makeBlock('scheduled'), vi.fn())
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows no buttons to a student', () => {
    loginAs('student', 'student-1')
    renderBlock(makeBlock('scheduled'), vi.fn())
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('WeeklySchedule status handler', () => {
  it('passes the status handler down to each block', () => {
    const onStatusChange = vi.fn()
    render(
      <MemoryRouter>
        <WeeklySchedule
          blocks={[makeBlock('scheduled')]}
          onStatusChange={onStatusChange}
        />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: /open session/i }))
    expect(onStatusChange).toHaveBeenCalledWith('b1', 'open')
  })
})