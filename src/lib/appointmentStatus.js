export const toRecordStatus = 'por_registar'

export function displayStatus({ status, endsAt }, now) {
  const hasEnded = new Date(endsAt).getTime() <= new Date(now).getTime()

  return status === 'confirmada' && hasEnded ? toRecordStatus : status
}

export function storedStatus(status) {
  return status === toRecordStatus ? 'confirmada' : status
}

function hasStarted({ startsAt }, now) {
  return new Date(startsAt).getTime() <= new Date(now).getTime()
}

export function canCancel({ status }) {
  return storedStatus(status) === 'confirmada'
}

export function canMove(appointment, now) {
  return canCancel(appointment) && !hasStarted(appointment, now)
}

export function availableStatusChanges(appointment, now) {
  if (storedStatus(appointment.status) !== 'confirmada') return ['confirmada']

  return hasStarted(appointment, now) ? ['concluida', 'faltou'] : []
}
