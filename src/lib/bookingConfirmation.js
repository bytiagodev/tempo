function isText(value) {
  return typeof value === 'string' && value.trim() !== ''
}

function isInstant(value) {
  return isText(value) && !Number.isNaN(Date.parse(value))
}

export function readConfirmation(state) {
  const { reference, service, physiotherapistName, appointmentStart } =
    state ?? {}
  const isComplete =
    isText(reference) && isText(service?.name) && isInstant(appointmentStart)

  if (!isComplete) return null

  return {
    reference,
    serviceName: service.name,
    physiotherapistName: isText(physiotherapistName)
      ? physiotherapistName
      : undefined,
    appointmentStart,
  }
}
