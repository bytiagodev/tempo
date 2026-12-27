import { useLoaderData } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { useRevalidateWhileOpen } from '@/hooks/useRevalidateWhileOpen'
import { buildPageTitle } from '@/lib/pageTitle'
import { splitAppointments } from '@/lib/patientRecord'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { PageHeading } from '@/pages/backoffice/PageHeading'
import { AppointmentGroup } from '@/pages/backoffice/patientRecord/AppointmentGroup'
import { BackToList } from '@/pages/backoffice/patientRecord/BackToList'
import {
  ContactDetails,
  InternalNote,
} from '@/pages/backoffice/patientRecord/PatientDetails'

function PatientRecord({ record }) {
  const now = useCurrentTime()
  const { patient, appointments } = record
  const { upcoming, past } = splitAppointments(appointments, now)

  return (
    <>
      <PageHeading className="mb-3 wrap-anywhere">
        {patient.fullName}
      </PageHeading>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-8">
          <ContactDetails patient={patient} />
          <InternalNote note={patient.internalNote} />
        </div>
        <div className="flex flex-col gap-8">
          <AppointmentGroup
            id="proximas-consultas"
            title="Próximas consultas"
            parameter="proximas"
            appointments={upcoming}
            emptyText="Sem próximas consultas."
            now={now}
          />
          <AppointmentGroup
            id="consultas-anteriores"
            title="Consultas anteriores"
            parameter="anteriores"
            appointments={past}
            emptyText="Sem consultas anteriores."
            now={now}
          />
        </div>
      </div>
    </>
  )
}

function PatientNotFound() {
  return (
    <>
      <PageHeading>Paciente não encontrado</PageHeading>
      <p className="max-w-reading">
        Este paciente não existe ou o endereço está errado.
      </p>
    </>
  )
}

function PatientFailure() {
  return (
    <>
      <PageHeading>Paciente</PageHeading>
      <div role="alert">
        <LoadingFailure message="Não foi possível carregar o paciente." />
      </div>
    </>
  )
}

function PatientContent({ outcome, record }) {
  if (outcome === 'found') return <PatientRecord record={record} />
  if (outcome === 'not_found') return <PatientNotFound />

  return <PatientFailure />
}

export function PatientPage() {
  const data = useLoaderData()
  useRevalidateWhileOpen()

  return (
    <div className="flex max-w-5xl flex-col gap-2 max-md:-mt-2">
      <PageMetadata title={buildPageTitle('Paciente')} />
      <BackToList />
      <PatientContent {...data} />
    </div>
  )
}
