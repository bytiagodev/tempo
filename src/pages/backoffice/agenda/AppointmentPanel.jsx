import { useRef, useState } from 'react'
import { Dialog } from '@/components/Dialog'
import { Link } from '@/components/Link'
import { dayTitle, formatTimeRange } from '@/lib/agendaTexts'
import { canCancel } from '@/lib/appointmentStatus'
import { sourceLabels } from '@/lib/appointmentStatusLabels'
import { emailHref, formatMobilePhone, phoneHref } from '@/lib/contactLinks'
import { lisbonDayOf } from '@/lib/time'
import { AppointmentActions } from '@/pages/backoffice/agenda/AppointmentActions'
import { CancelDialog } from '@/pages/backoffice/agenda/CancelDialog'
import { StatusActions } from '@/pages/backoffice/agenda/StatusActions'

const contactLinkClasses = 'inline-flex min-h-10 items-center wrap-anywhere'

function Detail({ term, children }) {
  return (
    <div className="col-span-full grid min-h-10 grid-cols-subgrid items-center py-1">
      <dt className="text-small text-ink-muted">{term}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  )
}

function AppointmentDetails({ appointment }) {
  const { patientPhone, patientEmail } = appointment

  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 divide-y divide-border border-y border-border">
      <Detail term="Telemóvel">
        <Link href={phoneHref(patientPhone)} className={contactLinkClasses}>
          {formatMobilePhone(patientPhone)}
        </Link>
      </Detail>
      {patientEmail && (
        <Detail term="Email">
          <Link href={emailHref(patientEmail)} className={contactLinkClasses}>
            {patientEmail}
          </Link>
        </Detail>
      )}
      <Detail term="Serviço">{appointment.serviceName}</Detail>
      <Detail term="Fisioterapeuta">{appointment.physiotherapistName}</Detail>
      <Detail term="Marcação">{sourceLabels[appointment.source]}</Detail>
      <Detail term="Referência">{appointment.reference}</Detail>
    </dl>
  )
}

function useCancelConfirmation(appointment) {
  const [isAsked, setIsAsked] = useState(false)
  const isOpen = isAsked && canCancel(appointment)

  if (isAsked && !isOpen) setIsAsked(false)

  return {
    isOpen,
    ask: () => setIsAsked(true),
    close: () => setIsAsked(false),
  }
}

export function AppointmentPanel({
  appointment,
  today,
  agenda,
  statusChange,
  announcement,
  onClose,
}) {
  const isClosingRef = useRef(false)
  const cancelConfirmation = useCancelConfirmation(appointment)

  function closeOnce() {
    if (isClosingRef.current) return

    isClosingRef.current = true
    onClose()
  }

  return (
    <>
      <Dialog
        open
        onClose={closeOnce}
        title={appointment.patientName}
        density="backoffice"
        placement="sheet"
      >
        <div className="flex flex-col gap-6">
          {announcement && !statusChange.result && (
            <p role="status" className="font-bold text-success">
              {announcement}
            </p>
          )}
          <p>
            <span className="block first-letter:uppercase">
              {dayTitle(lisbonDayOf(appointment.startsAt), today)}
            </span>
            <span className="block font-display text-heading-3 tabular-nums">
              {formatTimeRange(appointment)}
            </span>
          </p>
          <StatusActions
            appointment={appointment}
            statusChange={
              cancelConfirmation.isOpen
                ? { ...statusChange, result: undefined }
                : statusChange
            }
          />
          <AppointmentDetails appointment={appointment} />
          <AppointmentActions
            appointment={appointment}
            agenda={agenda}
            onAskToCancel={cancelConfirmation.ask}
          />
        </div>
      </Dialog>
      {cancelConfirmation.isOpen && (
        <CancelDialog
          appointment={appointment}
          today={today}
          statusChange={statusChange}
          onClose={cancelConfirmation.close}
        />
      )}
    </>
  )
}
