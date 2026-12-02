import { useEffect, useState } from 'react'
import { useAuth } from '../../context/useAuth'
import { supabase } from '../../lib/supabase'
import AddOfficeHoursForm from './AddOfficeHoursForm'
import WeeklySchedule from './WeeklySchedule'
import { addOfficeHour, getOfficeHours } from './scheduleApi'
import type { NewOfficeHour, OfficeHour } from './types'

export default function SchedulePage() {
  const { profile } = useAuth()
  const canEdit = profile?.role === 'tutor' || profile?.role === 'professor'

  const [blocks, setBlocks] = useState<OfficeHour[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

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
        {!loading && !loadError && <WeeklySchedule blocks={blocks} />}
      </div>
    </div>
  )
}