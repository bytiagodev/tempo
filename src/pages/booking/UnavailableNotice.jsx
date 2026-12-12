const unavailableChoiceMessages = {
  day: 'Já não há horas livres nesse dia. Escolha outro.',
  time: 'Esta hora já não está livre. Escolha outra.',
}

export function UnavailableNotice({ id, unavailableChoice }) {
  return (
    <p
      id={id}
      className="mb-4 rounded-card border border-warning bg-warning-tint p-4 font-bold text-warning"
    >
      {unavailableChoiceMessages[unavailableChoice]}
    </p>
  )
}
