import { isAccessError } from '@/lib/accessErrors'

export const failedSaveText =
  'Não foi possível guardar. Tente de novo: se já ficou guardado, não fica repetido.'

export function readWarnedSaveOutcome(
  { data, error },
  confirmedAppointmentIds,
  refusalTexts,
) {
  if (error) {
    if (isAccessError(error)) return { outcome: 'access_refused' }

    return {
      outcome: Object.hasOwn(refusalTexts, error.message)
        ? error.message
        : 'failed',
    }
  }

  if (data.saved) return { outcome: 'saved' }

  return {
    outcome: 'affected',
    appointments: data.affected,
    changedSinceWarning: confirmedAppointmentIds.length > 0,
  }
}

export function warningTitle(
  { appointments, changedSinceWarning },
  { noneLeft, one, several },
) {
  const count = appointments.length

  if (count === 0) return noneLeft

  const counted = count === 1 ? one : several(count)

  return changedSinceWarning
    ? `As consultas afetadas mudaram e nada foi guardado. ${counted}`
    : `${counted} Ainda nada foi guardado.`
}
