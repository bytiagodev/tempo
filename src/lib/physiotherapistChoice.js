export const noPreference = { id: 'qualquer', full_name: 'Sem preferência' }

export function hasPhysiotherapistChoice(physiotherapists) {
  return physiotherapists.length > 1
}

export function listPhysiotherapistChoices(physiotherapists) {
  return [noPreference, ...physiotherapists]
}

export function physiotherapistsBehind(choice, physiotherapists) {
  return choice.id === noPreference.id ? physiotherapists : [choice]
}

export function toRequestedPhysiotherapistId(choiceId) {
  return choiceId === noPreference.id ? null : choiceId
}
