import { useEffect, useState } from 'react'
import { useAuth } from '../../context/useAuth'
import { supabase } from '../../lib/supabase'
import AddOfficeHoursForm from './AddOfficeHoursForm'
import WeeklySchedule from './WeeklySchedule'
import {
  addOfficeHour,
  getOfficeHours,
  updateOfficeHourStatus,
} from './scheduleApi'
import type { NewOfficeHour, OfficeHour, OfficeHourStatus } from './types'

export default function SchedulePage() {
  const { profile } = useAuth()
  const canEdit = profile?.role === 'staff'

  const [blocks, setBlocks] = useState<OfficeHour[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getOfficeHours()
        if (!cancelled) setBlocks(data)
      } catch (err) {
        console.error(
          'getOfficeHours failed:',
          err instanceof Error ? err.message : JSON.stringify(err),
        )
        if (!cancelled) {
          setLoadError('Could not load office hours. Please try again.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleAdd(newBlock: NewOfficeHour) {
    const { data } = await supabase.auth.getUser()
    if (!data.user) {
      throw new Error('You need to be logged in to add office hours.')
    }
    const saved = await addOfficeHour(newBlock, data.user.id)
    setBlocks((prev) => [...prev, saved])
  }

  async function handleStatusChange(id: string, status: OfficeHourStatus) {
    setActionError('')
    try {
      const updated = await updateOfficeHourStatus(id, status)
      setBlocks((prev) => prev.map((b) => (b.id === id ? updated : b)))
    } catch (err) {
      console.error(
        'updateOfficeHourStatus failed:',
        err instanceof Error ? err.message : JSON.stringify(err),
      )
      setActionError('Could not update that session. Please try again.')
    }
  }

  return (
    <div>
      <h1 className="font-display text-4xl text-ink">Weekly schedule</h1>

      {canEdit && (
        <div className="mt-6">
          <AddOfficeHoursForm onSubmit={handleAdd} />
        </div>
      )}

      <div className="mt-8">
        {loading && <p className="text-ink-muted">Loading office hours...</p>}
        {loadError && (
          <p className="rounded-control bg-problem-bg px-3 py-2 text-problem-fg">
            {loadError}
          </p>
        )}
        {actionError && (
          <p className="mb-4 rounded-control bg-problem-bg px-3 py-2 text-problem-fg">
            {actionError}
          </p>
        )}
        {!loading && !loadError && (
          <WeeklySchedule
            blocks={blocks}
            onStatusChange={canEdit ? handleStatusChange : undefined}
          />
        )}
      </div>
    </div>
  )
}
