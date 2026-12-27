export const joana = {
  id: 'joana',
  full_name: 'Joana Sarmento',
  active: true,
}

export const duarte = {
  id: 'duarte',
  full_name: 'Duarte Meireles',
  active: true,
}

export function hoursRows(physiotherapistId) {
  return [
    ['09:00:00', '13:00:00'],
    ['14:30:00', '19:30:00'],
  ].map(([startsAt, endsAt]) => ({
    physiotherapist_id: physiotherapistId,
    starts_at: startsAt,
    ends_at: endsAt,
  }))
}

export function appointmentRow(
  id,
  physiotherapistId,
  startsAt,
  endsAt,
  status = 'confirmada',
  patientName = `Paciente ${id}`,
) {
  return {
    id,
    physiotherapist_id: physiotherapistId,
    starts_at: startsAt,
    ends_at: endsAt,
    status,
    reference: 'TP-4K7Q',
    source: 'online',
    patient_id: `patient-${id}`,
    patients: { full_name: patientName, phone: '910000001', email: null },
    services: { name: 'Sessão de fisioterapia' },
  }
}

export function timeOffRow(physiotherapistId, startsAt, endsAt, reason = null) {
  return {
    physiotherapist_id: physiotherapistId,
    starts_at: startsAt,
    ends_at: endsAt,
    reason,
  }
}
