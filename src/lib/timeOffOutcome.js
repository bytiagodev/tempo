import { isAccessError } from '@/lib/accessErrors'
import {
  failedSaveText,
  readWarnedSaveOutcome,
  warningTitle,
} from '@/lib/warnedSaveOutcome'

const invalidText = 'Confirme os dias e as horas. Nada foi guardado.'

const refusalTexts = {
  time_off_exists:
    'Já há uma ausência para a mesma pessoa e o mesmo período. Nada foi guardado.',
  time_off_already_saved:
    'Uma tentativa anterior já ficou guardada com outros dados, que estão na lista. Para adicionar outra, cancele e comece de novo.',
  physiotherapist_unavailable:
    'Este fisioterapeuta já não está ativo. Nada foi guardado.',
  invalid_details: invalidText,
  last_day_before_first: invalidText,
  end_before_start: invalidText,
  first_day_in_the_past: invalidText,
  too_far_ahead: invalidText,
  too_long: invalidText,
  already_over: invalidText,
}

const warningSentences = {
  noneLeft:
    'Já nenhuma consulta fica dentro deste período. Nada foi guardado: guarde de novo.',
  one: '1 consulta marcada fica dentro deste período.',
  several: (count) => `${count} consultas marcadas ficam dentro deste período.`,
}

export function readAddTimeOffOutcome(reply, confirmedAppointmentIds) {
  return readWarnedSaveOutcome(reply, confirmedAppointmentIds, refusalTexts)
}

export function addTimeOffRefusalText(outcome) {
  return refusalTexts[outcome] ?? failedSaveText
}

export function timeOffWarningTitle(result) {
  return warningTitle(result, warningSentences)
}

export function readRemoveTimeOffOutcome({ error }) {
  if (!error) return { outcome: 'removed' }

  return { outcome: isAccessError(error) ? 'access_refused' : 'failed' }
}
