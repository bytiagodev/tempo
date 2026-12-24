import { useState } from 'react'
import { useLoaderData, useLocation } from 'react-router'
import { ButtonLink } from '@/components/ButtonLink'
import { PageMetadata } from '@/components/PageMetadata'
import { agendaPath } from '@/lib/agendaAddress'
import { buildPageTitle } from '@/lib/pageTitle'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { NewAppointmentForm } from '@/pages/backoffice/newAppointment/NewAppointmentForm'
import { PageHeading } from '@/pages/backoffice/PageHeading'

export function NewAppointmentPage() {
  const loaded = useLoaderData()
  const { state } = useLocation()
  const [firstLoaded, setFirstLoaded] = useState(null)

  if (!firstLoaded && loaded.rows) setFirstLoaded(loaded)

  return (
    <div className="max-w-content">
      <PageMetadata title={buildPageTitle('Marcar consulta')} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <PageHeading className="">Marcar consulta</PageHeading>
        <ButtonLink
          to={agendaPath(state?.agenda ?? { lisbonDay: loaded.lisbonDay })}
          variant="secondary"
          density="backoffice"
        >
          Voltar à agenda
        </ButtonLink>
      </div>
      <p className="mb-6 bg-background-alt px-4 py-2 text-small">
        Demonstração: use apenas dados inventados.
      </p>
      {firstLoaded ? (
        <NewAppointmentForm firstLoaded={firstLoaded} />
      ) : (
        <LoadingFailure message="Não foi possível carregar a marcação." />
      )}
    </div>
  )
}
