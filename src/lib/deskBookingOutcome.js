import { isAccessError } from '@/lib/accessErrors'

const failedText =
  'Não foi possível confirmar a marcação. Tente de novo: se já ficou guardada, não fica repetida.'

const refusalTexts = {
  slot_unavailable:
    'Esta hora acabou de ficar ocupada. Escolha outra: o resto continua preenchido.',
  service_unavailable: 'Este serviço já não pode ser marcado. Escolha outro.',
  physiotherapist_unavailable:
    'Já não é possível marcar com esta pessoa. Escolha outra.',
  patient_exists: 'Já existe um paciente com este nome e telemóvel:',
  patient_not_found:
    'Este paciente já não existe. Procure de novo ou crie um paciente.',
  patient_already_booked:
    'Este paciente já tem uma consulta a esta hora. Veja a agenda desse dia antes de marcar outra.',
  invalid_details: 'Confirme o nome, o telemóvel e o email do paciente.',
}

export function readDeskBookingOutcome(error) {
  if (!error) return 'booked'
  if (isAccessError(error)) return 'access_refused'

  return error.message in refusalTexts ? error.message : 'failed'
}

export function deskBookingRefusalText(outcome) {
  return refusalTexts[outcome] ?? failedText
}

export function asksForFreshTimes(outcome) {
  return outcome in refusalTexts
}
