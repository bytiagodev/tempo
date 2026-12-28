import {
  failedSaveText,
  readWarnedSaveOutcome,
  warningTitle,
} from '@/lib/warnedSaveOutcome'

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

const warningSentences = {
  noneLeft:
    'Já nenhuma consulta fica fora do novo horário. Nada foi guardado: guarde de novo.',
  one: '1 consulta marcada fica fora do novo horário.',
  several: (count) => `${count} consultas marcadas ficam fora do novo horário.`,
}

export function readWorkingHoursOutcome(reply, confirmedAppointmentIds) {
  return readWarnedSaveOutcome(reply, confirmedAppointmentIds, refusalTexts)
}

export function workingHoursRefusalText(outcome) {
  return refusalTexts[outcome] ?? failedSaveText
}

export function affectedWarningTitle(result) {
  return warningTitle(result, warningSentences)
}
