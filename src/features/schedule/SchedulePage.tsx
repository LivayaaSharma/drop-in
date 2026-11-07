import { useState } from 'react'
import AddOfficeHoursForm from './AddOfficeHoursForm'
import WeeklySchedule from './WeeklySchedule'
import { fakeOfficeHours } from './fakeOfficeHours'
import type { NewOfficeHour, OfficeHour } from './types'

export default function SchedulePage() {
  const [blocks, setBlocks] = useState<OfficeHour[]>(fakeOfficeHours)

  function handleAdd(newBlock: NewOfficeHour) {
    const block: OfficeHour = {
      ...newBlock,
      id: crypto.randomUUID(),
      host_id: 'tutor-1',
      status: 'scheduled',
    }
    setBlocks((prev) => [...prev, block])
  }

  return (
    <div className="min-h-screen bg-page p-8">
      <h1 className="font-display text-4xl text-ink">Weekly schedule</h1>
      <div className="mt-6">
        <AddOfficeHoursForm onSubmit={handleAdd} />
      </div>
      <div className="mt-8">
        <WeeklySchedule blocks={blocks} />
      </div>
    </div>
  )
}