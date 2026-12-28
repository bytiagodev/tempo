import { isAccessError } from '@/lib/accessErrors'

const failedText =
  'Não foi possível guardar. Tente de novo: se já ficou guardado, não fica repetido.'
const invalidText = 'Confirme os períodos de cada dia. Nada foi guardado.'

const refusalTexts = {
  hours_changed:
    'O horário foi alterado entretanto por outra pessoa e nada foi guardado. Ao ver o horário atual, perde as alterações que fez aqui.',
  physiotherapist_unavailable:
    'Este fisioterapeuta já não está ativo. Nada foi guardado.',
  invalid_periods: invalidText,
  period_ends_before_start: invalidText,
  periods_overlap: invalidText,
  too_many_periods: invalidText,
}

export function readWorkingHoursOutcome(
  { data, error },
  confirmedAppointmentIds,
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

export function workingHoursRefusalText(outcome) {
  return refusalTexts[outcome] ?? failedText
}

export function affectedWarningTitle({ appointments, changedSinceWarning }) {
  const count = appointments.length

  if (count === 0) {
    return 'Já nenhuma consulta fica fora do novo horário. Nada foi guardado: guarde de novo.'
  }

  const counted =
    count === 1
      ? '1 consulta marcada fica fora do novo horário.'
      : `${count} consultas marcadas ficam fora do novo horário.`

  return changedSinceWarning
    ? `As consultas afetadas mudaram e nada foi guardado. ${counted}`
    : `${counted} Ainda nada foi guardado.`
}
