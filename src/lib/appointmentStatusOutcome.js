import { isAccessError } from '@/lib/accessErrors'

const reportedOutcomes = [
  'status_changed',
  'slot_unavailable',
  'appointment_not_started',
  'appointment_not_found',
]

const failedText = 'Não foi possível guardar a alteração. Tente de novo.'

const changedTexts = {
  concluida: 'Consulta registada como concluída.',
  faltou: 'Consulta registada como falta.',
  cancelada: 'Consulta cancelada.',
  confirmada: 'Consulta reposta como confirmada.',
}

const refusalTexts = {
  status_changed:
    'O estado desta consulta já tinha sido alterado. A agenda mostra agora o estado atual.',
  slot_unavailable:
    'Esta hora já não está livre: há outra consulta ou uma ausência. A consulta continua cancelada.',
  appointment_not_started:
    'A consulta só pode ser registada a partir da hora de início.',
  appointment_not_found: 'Esta consulta já não existe.',
}

export function readStatusChangeOutcome(error) {
  if (!error) return 'changed'
  if (isAccessError(error)) return 'access_refused'

  return reportedOutcomes.includes(error.message) ? error.message : 'failed'
}

export function statusChangeText({ outcome, newStatus }) {
  if (outcome === 'changed') return changedTexts[newStatus]

  return refusalTexts[outcome] ?? failedText
}
