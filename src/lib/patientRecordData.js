import { readEveryRow } from '@/lib/everyRow'
import { supabase } from '@/lib/supabase'

function toPatient(row) {
  return {
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
    nif: row.nif,
    internalNote: row.internal_note,
  }
}

function toAppointment(row) {
  return {
    id: row.id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
    serviceName: row.services.name,
    physiotherapistName: row.physiotherapists.full_name,
  }
}

export async function fetchPatientDetails(patientId) {
  const { data, error } = await supabase
    .from('patients')
    .select('full_name, phone, email, nif, internal_note')
    .eq('id', patientId)
    .maybeSingle()

  if (error) throw error
  return data ? toPatient(data) : null
}

function appointmentReader(patientId) {
  return async function readAppointments(firstRow, lastRow) {
    const { data, count, error } = await supabase
      .from('appointments')
      .select(
        'id, starts_at, ends_at, status, services(name), physiotherapists(full_name)',
        { count: 'exact' },
      )
      .eq('patient_id', patientId)
      .order('starts_at', { ascending: false })
      .order('id')
      .range(firstRow, lastRow)

    if (error) throw error
    return { rows: data, total: count }
  }
}

export async function fetchPatientRecord(patientId) {
  const [patient, appointmentRows] = await Promise.all([
    fetchPatientDetails(patientId),
    readEveryRow(appointmentReader(patientId)),
  ])

  if (!patient) return null

  return { patient, appointments: appointmentRows.map(toAppointment) }
}
