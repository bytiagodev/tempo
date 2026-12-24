import { useState } from 'react'
import { useLoaderData, useLocation } from 'react-router'
import { ButtonLink } from '@/components/ButtonLink'
import { PageMetadata } from '@/components/PageMetadata'
import { agendaPath } from '@/lib/agendaAddress'
import { buildPageTitle } from '@/lib/pageTitle'
import { lisbonDayOf } from '@/lib/time'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { MoveAppointmentForm } from '@/pages/backoffice/moveAppointment/MoveAppointmentForm'
import { PageHeading } from '@/pages/backoffice/PageHeading'

function pathToAppointment(appointment, shownAgenda) {
  const { id, startsAt, physiotherapistId } = appointment
  const keepsFilter = shownAgenda?.physiotherapistId === physiotherapistId

  return agendaPath({
    lisbonDay: lisbonDayOf(startsAt),
    physiotherapistId: keepsFilter ? physiotherapistId : undefined,
    view: shownAgenda?.view,
    appointmentId: id,
  })
}

export function MoveAppointmentPage() {
  const loaded = useLoaderData()
  const { state } = useLocation()
  const [firstLoaded, setFirstLoaded] = useState(null)

  if (!firstLoaded && loaded.rows && loaded.appointment) setFirstLoaded(loaded)

  const appointment = firstLoaded?.appointment ?? loaded.appointment
  const appointmentPathOf = (shown) => pathToAppointment(shown, state?.agenda)
  const isMissing = !loaded.failed && !loaded.appointment

  return (
    <div className="max-w-content">
      <PageMetadata title={buildPageTitle('Remarcar consulta')} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <PageHeading className="">Remarcar consulta</PageHeading>
        <ButtonLink
          to={appointment ? appointmentPathOf(appointment) : agendaPath()}
          replace
          variant="secondary"
          density="backoffice"
        >
          {appointment ? 'Voltar à consulta' : 'Voltar à agenda'}
        </ButtonLink>
      </div>
      {firstLoaded && (
        <MoveAppointmentForm
          firstLoaded={firstLoaded}
          appointmentPathOf={appointmentPathOf}
        />
      )}
      {!firstLoaded &&
        (isMissing ? (
          <p>Esta consulta já não existe.</p>
        ) : (
          <LoadingFailure message="Não foi possível carregar a consulta." />
        ))}
    </div>
  )
}
