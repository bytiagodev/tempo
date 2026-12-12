import { createClient } from '@supabase/supabase-js'
import { selectRows } from './database.js'
import { readLocalStack } from './localStack.js'

const { apiUrl, publishableKey } = readLocalStack()

const visitorClient = createClient(apiUrl, publishableKey, {
  auth: { persistSession: false },
})

export async function bookThroughApi({ serviceId, lisbonDay, time }, patient) {
  const [{ starts_at: appointmentStart }] = selectRows(
    `select public.lisbon_timestamp(:'day', :'time') as starts_at`,
    { day: lisbonDay, time },
  )
  const { data, error } = await visitorClient.rpc('book_appointment', {
    requested_service_id: serviceId,
    appointment_start: appointmentStart,
    patient_full_name: patient.fullName,
    patient_phone: patient.phone,
    honeypot: '',
  })

  return error ? error.message : data
}
