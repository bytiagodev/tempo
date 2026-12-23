export const toRecordStatus = 'por_registar'

export function displayStatus({ status, endsAt }, now) {
  const hasEnded = new Date(endsAt).getTime() <= new Date(now).getTime()

  return status === 'confirmada' && hasEnded ? toRecordStatus : status
}
