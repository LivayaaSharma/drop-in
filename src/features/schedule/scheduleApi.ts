import { supabase } from '../../lib/supabase'
import type { NewOfficeHour, OfficeHour, OfficeHourStatus } from './types'

export async function getOfficeHours(): Promise<OfficeHour[]> {
  const { data, error } = await supabase
    .from('office_hours')
    .select('*')
    .order('starts_at', { ascending: true })

  if (error) throw error
  return data as OfficeHour[]
}

export async function addOfficeHour(
  block: NewOfficeHour,
  hostId: string,
): Promise<OfficeHour> {
  const { data, error } = await supabase
    .from('office_hours')
    .insert({
      ...block,
      host_id: hostId,
      starts_at: new Date(block.starts_at).toISOString(),
      ends_at: new Date(block.ends_at).toISOString(),
    })
    .select()
    .single()

  if (error) throw error
  return data as OfficeHour
}

export async function updateOfficeHourStatus(
  id: string,
  status: OfficeHourStatus,
): Promise<OfficeHour> {
  const { data, error } = await supabase
    .from('office_hours')
    .update({ status })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as OfficeHour
}