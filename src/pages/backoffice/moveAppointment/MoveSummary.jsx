import { appointmentEnd } from '@/lib/deskBooking'
import { AppointmentMoment } from '@/pages/backoffice/moveAppointment/AppointmentMoment'

function Side({ term, className, children }) {
  return (
    <div className={className}>
      <dt className="text-small text-ink-muted">{term}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}

export function MoveSummary({ appointment, physiotherapist, slot, today }) {
  return (
    <dl aria-label="Mudança" className="grid gap-4 sm:grid-cols-2">
      <Side term="De">
        <AppointmentMoment
          start={appointment.startsAt}
          end={appointment.endsAt}
          physiotherapistName={appointment.physiotherapistName}
          today={today}
        />
      </Side>
      <Side term="Para" className="border-l-4 border-accent pl-3">
        {slot ? (
          <AppointmentMoment
            start={slot}
            end={appointmentEnd(slot, {
              duration_minutes: appointment.durationMinutes,
            })}
            physiotherapistName={physiotherapist.full_name}
            today={today}
          />
        ) : (
          'Por escolher'
        )}
      </Side>
    </dl>
  )
}
