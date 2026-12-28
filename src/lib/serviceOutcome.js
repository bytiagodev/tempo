import { failedSaveText, readWarnedSaveOutcome } from '@/lib/warnedSaveOutcome'

const invalidText = 'Confirme o preço e a duração. Nada foi guardado.'

const refusalTexts = {
  service_changed:
    'Este serviço foi alterado entretanto por outra pessoa e nada foi guardado. Ao ver os valores atuais, perde o que alterou neste serviço.',
  service_not_found: 'Este serviço já não existe. Nada foi guardado.',
  last_bookable_service:
    'É o único serviço que se pode marcar online, por isso não pode ser desativado. Nada foi guardado.',
  invalid_details: invalidText,
  price_out_of_range: invalidText,
  invalid_duration: invalidText,
}

const outcomesWithNewerValues = [
  'service_changed',
  'service_not_found',
  'last_bookable_service',
]

export function readServiceOutcome(reply) {
  return readWarnedSaveOutcome(reply, [], refusalTexts)
}

export function serviceRefusalText(outcome) {
  return refusalTexts[outcome] ?? failedSaveText
}

export function offersCurrentValues(outcome) {
  return outcomesWithNewerValues.includes(outcome)
}
