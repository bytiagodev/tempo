import { useEffect, useRef, useState } from 'react'
import { useLoaderData, useParams } from 'react-router'
import { ButtonLink } from '@/components/ButtonLink'
import { PageMetadata } from '@/components/PageMetadata'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { useRevalidateWhileOpen } from '@/hooks/useRevalidateWhileOpen'
import { buildPageTitle } from '@/lib/pageTitle'
import { savedText } from '@/lib/patientForm'
import { patientEditPath } from '@/lib/patientList'
import { openedFromRecordState, splitAppointments } from '@/lib/patientRecord'
import { savedPatientNotice } from '@/lib/savedPatientNotice'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { PageHeading } from '@/pages/backoffice/PageHeading'
import { AppointmentGroup } from '@/pages/backoffice/patientRecord/AppointmentGroup'
import { BackToList } from '@/pages/backoffice/patientRecord/BackToList'
import {
  ContactDetails,
  InternalNote,
} from '@/pages/backoffice/patientRecord/PatientDetails'

function SavedNotice({ patientId }) {
  const [kind] = useState(() => savedPatientNotice.kindFor(patientId))
  const statusRef = useRef(null)

  useEffect(() => {
    if (!kind) return

    savedPatientNotice.forget()
    statusRef.current.textContent = savedText(kind)
  }, [kind])

  return (
    <p
      ref={statusRef}
      role="status"
      className="mb-3 font-bold text-success empty:hidden"
    />
  )
}

function PatientRecord({ record }) {
  const { id: patientId } = useParams()
  const now = useCurrentTime()
  const { patient, appointments } = record
  const { upcoming, past } = splitAppointments(appointments, now)

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <PageHeading className="min-w-0 wrap-anywhere">
          {patient.fullName}
        </PageHeading>
        <ButtonLink
          to={patientEditPath(patientId)}
          state={openedFromRecordState}
          variant="secondary"
          density="backoffice"
        >
          Editar
        </ButtonLink>
      </div>
      <SavedNotice patientId={patientId} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-8 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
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
