import { formatLisbonDay, formatLisbonTime } from '@/lib/time'

function whenText(appointment) {
  const time = formatLisbonTime(appointment.startsAt)

  if (appointment.startsToday) return `hoje, ${time}`
  return `${formatLisbonDay(appointment.lisbonDay)}, ${time}`
}

export function NextAppointment({ appointment }) {
  if (!appointment) {
    return <p className="text-ink-muted">Não há consultas confirmadas.</p>
  }

  return (
    <div className="bg-background-alt p-4">
      <p className="mb-1 font-display text-heading-3">
        <time dateTime={appointment.startsAt}>{whenText(appointment)}</time>
      </p>
      <p className="font-bold wrap-anywhere">{appointment.patientName}</p>
      <p className="text-small wrap-anywhere">{appointment.serviceName}</p>
    </div>
  )
}
