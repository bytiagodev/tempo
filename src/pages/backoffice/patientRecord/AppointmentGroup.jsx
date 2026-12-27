import { useEffect, useRef } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { Button } from '@/components/Button'
import { agendaPath } from '@/lib/agendaAddress'
import { dayTitle, formatTimeRange } from '@/lib/agendaTexts'
import { displayStatus } from '@/lib/appointmentStatus'
import { classNames } from '@/lib/classNames'
import {
  appointmentCountText,
  appointmentsShownAtFirst,
} from '@/lib/patientRecord'
import { lisbonDayOf } from '@/lib/time'
import { AppointmentStatus } from '@/pages/backoffice/AppointmentStatus'

const showAllValue = 'todas'

function AppointmentRow({ appointment, now }) {
  const lisbonDay = lisbonDayOf(appointment.startsAt)
  const cancelled = appointment.status === 'cancelada'

  return (
    <li>
      <Link
        to={agendaPath({ lisbonDay, appointmentId: appointment.id })}
        className={classNames(
          'grid min-h-11 grid-cols-[minmax(0,1fr)_auto] content-center gap-x-3 px-2 py-2 hover:field-accent focus-visible:-outline-offset-3 @min-[39rem]:grid-cols-[20rem_minmax(0,1fr)_7rem] @min-[39rem]:gap-x-4',
          cancelled && 'text-ink-muted',
        )}
      >
        <span className="col-start-1">
          <span className="block font-bold underline underline-offset-4 first-letter:uppercase">
            {dayTitle(lisbonDay, lisbonDayOf(now))}
          </span>
          <span
            className={classNames('tabular-nums', cancelled && 'line-through')}
          >
            {formatTimeRange({
              start: appointment.startsAt,
              end: appointment.endsAt,
            })}
          </span>
        </span>
        <span className="col-span-full text-small wrap-anywhere @min-[39rem]:col-span-1 @min-[39rem]:col-start-2 @min-[39rem]:row-start-1">
          <span className="block">{appointment.serviceName}</span>
          <span className="block text-ink-muted">
            {appointment.physiotherapistName}
          </span>
        </span>
        <AppointmentStatus
          status={displayStatus(appointment, now)}
          className="col-start-2 row-start-1 self-start justify-self-end @min-[39rem]:col-start-3"
        />
      </Link>
    </li>
  )
}

function useShowAll(parameter) {
  const [searchParams, setSearchParams] = useSearchParams()
  const { state } = useLocation()
  const listRef = useRef(null)
  const wasAskedHereRef = useRef(false)
  const showsAll = searchParams.get(parameter) === showAllValue

  useEffect(() => {
    if (!showsAll || !wasAskedHereRef.current) return

    wasAskedHereRef.current = false
    listRef.current.querySelectorAll('a')[appointmentsShownAtFirst].focus()
  }, [showsAll])

  function showAll() {
    wasAskedHereRef.current = true
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set(parameter, showAllValue)
    setSearchParams(nextParams, {
      replace: true,
      preventScrollReset: true,
      state,
    })
  }

  return { showsAll, showAll, listRef }
}

export function AppointmentGroup({
  id,
  title,
  parameter,
  appointments,
  emptyText,
  now,
}) {
  const { showsAll, showAll, listRef } = useShowAll(parameter)
  const total = appointments.length
  const isCut = !showsAll && total > appointmentsShownAtFirst
  const shown = isCut
    ? appointments.slice(0, appointmentsShownAtFirst)
    : appointments

  return (
    <section aria-labelledby={id} className="@container">
      <h2 id={id} className="font-bold">
        {title}
      </h2>
      {total === 0 ? (
        <p className="mt-2 text-ink-muted">{emptyText}</p>
      ) : (
        <>
          <p className="mb-2 text-small text-ink-muted tabular-nums">
            {isCut
              ? `A mostrar ${shown.length} de ${appointmentCountText(total)}.`
              : appointmentCountText(total)}
          </p>
          <ol
            ref={listRef}
            className="divide-y divide-border border-y border-border"
          >
            {shown.map((appointment) => (
              <AppointmentRow
                key={appointment.id}
                appointment={appointment}
                now={now}
              />
            ))}
          </ol>
          {isCut && (
            <Button
              variant="secondary"
              density="backoffice"
              className="mt-3"
              onClick={showAll}
            >
              Mostrar as {appointmentCountText(total)}
            </Button>
          )}
        </>
      )}
    </section>
  )
}
