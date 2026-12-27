import { isAccessError } from '@/lib/accessErrors'

const failedText =
  'Não foi possível guardar. Tente de novo: se já ficou guardado, não fica repetido.'

const refusalTexts = {
  patient_exists: 'Já existe um paciente com este nome e telemóvel.',
  patient_changed:
    'Este paciente foi alterado entretanto e nada foi guardado. Veja o que mudou nos campos assinalados e guarde de novo.',
  unread_change:
    'Este paciente foi alterado entretanto e nada foi guardado. Tente de novo para ver o que mudou.',
  patient_not_found: 'Este paciente já não existe. Nada foi guardado.',
  invalid_details: 'Confirme o nome, o telemóvel, o email, o NIF e a nota.',
}

const databaseRefusals = [
  'patient_exists',
  'patient_changed',
  'patient_not_found',
  'invalid_details',
]

export function readPatientSaveOutcome(error) {
  if (!error) return 'saved'
  if (isAccessError(error)) return 'access_refused'

  return databaseRefusals.includes(error.message) ? error.message : 'failed'
}

export function patientSaveRefusalText(outcome) {
  return refusalTexts[outcome] ?? failedText
}
