import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ from: vi.fn() }))

vi.mock('../../lib/supabase', () => ({
  supabase: { from: mocks.from },
}))

import {
  addOfficeHour,
  getOfficeHours,
  updateOfficeHourStatus,
} from './scheduleApi'
import type { OfficeHour } from './types'

const row: OfficeHour = {
  id: '1',
  host_id: 'staff-1',
  course: 'CS10B',
  location: 'WCH 110',
  starts_at: '2026-10-26T14:00:00',
  ends_at: '2026-10-26T15:00:00',
  status: 'scheduled',
}

beforeEach(() => {
  mocks.from.mockReset()
})

describe('getOfficeHours', () => {
  it('reads office_hours ordered by start time', async () => {
    const order = vi.fn().mockResolvedValue({ data: [row], error: null })
    const select = vi.fn(() => ({ order }))
    mocks.from.mockReturnValue({ select })

    const result = await getOfficeHours()

    expect(mocks.from).toHaveBeenCalledWith('office_hours')
    expect(order).toHaveBeenCalledWith('starts_at', { ascending: true })
    expect(result).toEqual([row])
  })

  it('throws the Supabase error when the request fails', async () => {
    const error = { code: '42501', message: 'permission denied' }
    const order = vi.fn().mockResolvedValue({ data: null, error })
    mocks.from.mockReturnValue({ select: () => ({ order }) })

    await expect(getOfficeHours()).rejects.toEqual(error)
  })
})

describe('addOfficeHour', () => {
  it('inserts the block with the host id and ISO timestamps', async () => {
    const single = vi.fn().mockResolvedValue({ data: row, error: null })
    const select = vi.fn(() => ({ single }))
    const insert = vi.fn(() => ({ select }))
    mocks.from.mockReturnValue({ insert })

    const saved = await addOfficeHour(
      {
        course: 'CS10B',
        location: 'WCH 110',
        starts_at: '2026-10-26T14:00:00',
        ends_at: '2026-10-26T15:00:00',
      },
      'staff-1',
    )

    expect(mocks.from).toHaveBeenCalledWith('office_hours')
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        course: 'CS10B',
        host_id: 'staff-1',
        starts_at: new Date('2026-10-26T14:00:00').toISOString(),
        ends_at: new Date('2026-10-26T15:00:00').toISOString(),
      }),
    )
    expect(saved).toEqual(row)
  })

  it('throws the Supabase error when the insert is rejected', async () => {
    const error = { code: '42501', message: 'row-level security' }
    const single = vi.fn().mockResolvedValue({ data: null, error })
    mocks.from.mockReturnValue({
      insert: () => ({ select: () => ({ single }) }),
    })

    await expect(
      addOfficeHour(
        {
          course: 'CS10B',
          location: 'WCH 110',
          starts_at: '2026-10-26T14:00:00',
          ends_at: '2026-10-26T15:00:00',
        },
        'staff-1',
      ),
    ).rejects.toEqual(error)
  })
})

describe('updateOfficeHourStatus', () => {
  it('updates only the status of the matching row', async () => {
    const updated = { ...row, status: 'open' }
    const single = vi.fn().mockResolvedValue({ data: updated, error: null })
    const select = vi.fn(() => ({ single }))
    const eq = vi.fn(() => ({ select }))
    const update = vi.fn(() => ({ eq }))
    mocks.from.mockReturnValue({ update })

    const result = await updateOfficeHourStatus('1', 'open')

    expect(update).toHaveBeenCalledWith({ status: 'open' })
    expect(eq).toHaveBeenCalledWith('id', '1')
    expect(result.status).toBe('open')
  })

  it('throws the Supabase error when the update fails', async () => {
    const error = { code: '42501', message: 'permission denied' }
    const single = vi.fn().mockResolvedValue({ data: null, error })
    mocks.from.mockReturnValue({
      update: () => ({ eq: () => ({ select: () => ({ single }) }) }),
    })

    await expect(updateOfficeHourStatus('1', 'closed')).rejects.toEqual(error)
  })
})