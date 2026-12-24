import { isAccessError } from '@/lib/accessErrors'

const failedText = 'Não foi possível remarcar a consulta. Tente de novo.'

const refusalTexts = {
  slot_unavailable:
    'Esta hora acabou de ficar ocupada. Escolha outra: o resto continua escolhido.',
  physiotherapist_unavailable:
    'Já não é possível marcar com esta pessoa. Escolha outra.',
  patient_already_booked:
    'Este paciente já tem outra consulta a esta hora. Escolha outra hora.',
  appointment_unchanged:
    'Assim a consulta fica como está. Escolha outra hora ou outra pessoa.',
  appointment_changed:
    'Esta consulta foi alterada entretanto. Agora está como se mostra aqui.',
  status_changed: 'O estado desta consulta foi alterado entretanto.',
  appointment_started: 'Esta consulta já começou e não pode ser remarcada.',
  appointment_not_found: 'Esta consulta já não existe.',
}

const outcomesThatChangeTheAppointment = [
  'appointment_changed',
  'status_changed',
  'appointment_started',
  'appointment_not_found',
]

export function readMoveOutcome(error) {
  if (!error) return 'moved'
  if (isAccessError(error)) return 'access_refused'

  return error.message in refusalTexts ? error.message : 'failed'
}

export function moveRefusalText(outcome) {
  return refusalTexts[outcome] ?? failedText
}

export function asksForTheAppointmentAgain(outcome) {
  return outcomesThatChangeTheAppointment.includes(outcome)
}

export function asksForFreshTimes(outcome) {
  return outcome in refusalTexts
}
