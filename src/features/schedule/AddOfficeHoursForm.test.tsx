import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AddOfficeHoursForm from './AddOfficeHoursForm'

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function clickAdd() {
  fireEvent.click(screen.getByRole('button', { name: /add office hours/i }))
}

describe('AddOfficeHoursForm', () => {
  it('shows an error when required fields are empty', () => {
    const onSubmit = vi.fn()
    render(<AddOfficeHoursForm onSubmit={onSubmit} />)
    clickAdd()
    expect(screen.getByText(/please fill in/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows an error when the end time is before the start time', () => {
    const onSubmit = vi.fn()
    render(<AddOfficeHoursForm onSubmit={onSubmit} />)
    fill(/course/i, 'CS10B')
    fill(/location/i, 'WCH 110')
    fill(/date/i, '2026-10-26')
    fill(/start time/i, '15:00')
    fill(/end time/i, '14:00')
    clickAdd()
    expect(screen.getByText(/end time must be after/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits a valid block without a topic', async () => {
    const onSubmit = vi.fn()
    render(<AddOfficeHoursForm onSubmit={onSubmit} />)
    fill(/course/i, 'CS10B')
    fill(/location/i, 'WCH 110')
    fill(/date/i, '2026-10-26')
    fill(/start time/i, '14:00')
    fill(/end time/i, '15:00')
    clickAdd()
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        course: 'CS10B',
        location: 'WCH 110',
        topic: undefined,
        starts_at: '2026-10-26T14:00:00',
        ends_at: '2026-10-26T15:00:00',
      }),
    )
  })
})