export const toRecordStatus = 'por_registar'

export function displayStatus({ status, endsAt }, now) {
  const hasEnded = new Date(endsAt).getTime() <= new Date(now).getTime()

  return status === 'confirmada' && hasEnded ? toRecordStatus : status
}

export function storedStatus(status) {
  return status === toRecordStatus ? 'confirmada' : status
}

export function availableStatusChanges({ status, startsAt }, now) {
  if (storedStatus(status) !== 'confirmada') return ['confirmada']

  const hasStarted = new Date(startsAt).getTime() <= new Date(now).getTime()
  return hasStarted ? ['concluida', 'faltou'] : []
}
