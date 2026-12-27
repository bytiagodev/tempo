export const appointmentsShownAtFirst = 10

export const openedFromListState = { openedFromList: true }
export const openedFromRecordState = { openedFromRecord: true }

const patientIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isPatientId(text) {
  return patientIdPattern.test(text ?? '')
}

export function splitAppointments(appointments, now) {
  const nowTime = new Date(now).getTime()
  const inTimeOrder = [...appointments].sort(
    (first, second) => Date.parse(first.startsAt) - Date.parse(second.startsAt),
  )
  const hasEnded = ({ endsAt }) => Date.parse(endsAt) <= nowTime

  return {
    upcoming: inTimeOrder.filter((appointment) => !hasEnded(appointment)),
    past: inTimeOrder.filter(hasEnded).reverse(),
  }
}

export function appointmentCountText(total) {
  return total === 1 ? '1 consulta' : `${total} consultas`
}
