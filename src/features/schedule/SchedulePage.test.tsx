import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  getUser: vi.fn(),
  getOfficeHours: vi.fn(),
  addOfficeHour: vi.fn(),
  updateOfficeHourStatus: vi.fn(),
}))

vi.mock('../../context/useAuth', () => ({ useAuth: mocks.useAuth }))
vi.mock('../../lib/supabase', () => ({
  supabase: { auth: { getUser: mocks.getUser } },
}))
vi.mock('./scheduleApi', () => ({
  getOfficeHours: mocks.getOfficeHours,
  addOfficeHour: mocks.addOfficeHour,
  updateOfficeHourStatus: mocks.updateOfficeHourStatus,
}))

import SchedulePage from './SchedulePage'
import type { OfficeHour } from './types'

const block: OfficeHour = {
  id: '1',
  host_id: 'staff-1',
  course: 'CS10B',
  location: 'WCH 110',
  starts_at: '2026-10-26T14:00:00',
  ends_at: '2026-10-26T15:00:00',
  status: 'scheduled',
}

function loginAs(role: 'staff' | 'student') {
  const id = role === 'staff' ? 'staff-1' : 'student-1'
  mocks.useAuth.mockReturnValue({ profile: { id, role } })
}

function renderPage() {
  return render(
    <MemoryRouter>
      <SchedulePage />
    </MemoryRouter>,
  )
}

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.getOfficeHours.mockResolvedValue([block])
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'staff-1' } } })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('SchedulePage loading', () => {
  it('shows a loading message, then the loaded blocks', async () => {
    loginAs('student')
    renderPage()
    expect(screen.getByText(/loading office hours/i)).toBeInTheDocument()
    expect(await screen.findByText('CS10B')).toBeInTheDocument()
    expect(screen.queryByText(/loading office hours/i)).not.toBeInTheDocument()
  })

  it('shows an error message when loading fails', async () => {
    loginAs('student')
    mocks.getOfficeHours.mockRejectedValue({ code: '42501' })
    renderPage()
    expect(
      await screen.findByText(/could not load office hours/i),
    ).toBeInTheDocument()
  })
})

describe('SchedulePage roles', () => {
  it('shows the add form and status buttons to the hosting staff member', async () => {
    loginAs('staff')
    renderPage()
    await screen.findByText('CS10B')
    expect(
      screen.getByRole('heading', { name: /add office hours/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /open session/i }),
    ).toBeInTheDocument()
  })

  it('hides the add form and status buttons from students', async () => {
    loginAs('student')
    renderPage()
    await screen.findByText('CS10B')
    expect(
      screen.queryByRole('heading', { name: /add office hours/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /open session/i }),
    ).not.toBeInTheDocument()
  })
})

describe('SchedulePage adding a block', () => {
  it('saves a new block with the logged-in user as host and shows it', async () => {
    loginAs('staff')
    mocks.addOfficeHour.mockResolvedValue({
      id: '2',
      host_id: 'staff-1',
      course: 'CS99',
      location: 'Room 1',
      starts_at: '2026-10-27T10:00:00',
      ends_at: '2026-10-27T11:00:00',
      status: 'scheduled',
    })
    renderPage()
    await screen.findByText('CS10B')

    fill(/course/i, 'CS99')
    fill(/location/i, 'Room 1')
    fill(/date/i, '2026-10-27')
    fill(/start time/i, '10:00')
    fill(/end time/i, '11:00')
    fireEvent.click(screen.getByRole('button', { name: /add office hours/i }))

    await waitFor(() =>
      expect(mocks.addOfficeHour).toHaveBeenCalledWith(
        expect.objectContaining({ course: 'CS99', location: 'Room 1' }),
        'staff-1',
      ),
    )
    expect(await screen.findByText('CS99')).toBeInTheDocument()
  })
})

describe('SchedulePage status changes', () => {
  it('opens a session and updates the badge', async () => {
    loginAs('staff')
    mocks.updateOfficeHourStatus.mockResolvedValue({ ...block, status: 'open' })
    renderPage()
    await screen.findByText('CS10B')

    fireEvent.click(screen.getByRole('button', { name: /open session/i }))

    await waitFor(() =>
      expect(mocks.updateOfficeHourStatus).toHaveBeenCalledWith('1', 'open'),
    )
    expect(await screen.findByText('Open')).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: /close session/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /view tutor queue/i }),
    ).toBeInTheDocument()
  })

  it('shows an error and keeps the old status when the update fails', async () => {
    loginAs('staff')
    mocks.updateOfficeHourStatus.mockRejectedValue(new Error('denied'))
    renderPage()
    await screen.findByText('CS10B')

    fireEvent.click(screen.getByRole('button', { name: /open session/i }))

    expect(
      await screen.findByText(/could not update that session/i),
    ).toBeInTheDocument()
    expect(screen.getByText('Scheduled')).toBeInTheDocument()
  })
})