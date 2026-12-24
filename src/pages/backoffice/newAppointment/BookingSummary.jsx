import { dayTitle, formatTimeRange } from '@/lib/agendaTexts'
import { appointmentEnd } from '@/lib/deskBooking'
import { panelHeadingClasses } from '@/lib/headingClasses'
import { lisbonDayOf } from '@/lib/time'

function SummaryLine({ term, children }) {
  return (
    <div className="col-span-full grid grid-cols-subgrid items-baseline py-1">
      <dt className="text-small text-ink-muted">{term}</dt>
      <dd className="min-w-0 wrap-anywhere">
        {children || <span className="text-ink-muted">Por escolher</span>}
      </dd>
    </div>
  )
}

export function BookingSummary({
  patientName,
  service,
  physiotherapist,
  slot,
  today,
}) {
  return (
    <section aria-labelledby="resumo-da-marcacao">
      <h2 id="resumo-da-marcacao" className={panelHeadingClasses.backoffice}>
        Resumo
      </h2>
      <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
        <SummaryLine term="Paciente">{patientName}</SummaryLine>
        <SummaryLine term="Serviço">{service?.name}</SummaryLine>
        <SummaryLine term="Fisioterapeuta">
          {physiotherapist?.full_name}
        </SummaryLine>
        <SummaryLine term="Dia e hora">
          {slot && (
            <span className="font-bold">
              {dayTitle(lisbonDayOf(slot), today)},{' '}
              <span className="whitespace-nowrap tabular-nums">
                {formatTimeRange({
                  start: slot,
                  end: appointmentEnd(slot, service),
                })}
              </span>
            </span>
          )}
        </SummaryLine>
      </dl>
    </section>
  )
}
