import { useState } from 'react'
import { useLoaderData, useLocation, useParams } from 'react-router'
import { patientRecordPath } from '@/lib/patientList'
import { BackLink } from '@/pages/backoffice/BackLink'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { PatientForm } from '@/pages/backoffice/patientForm/PatientForm'
import { PatientFormFrame } from '@/pages/backoffice/patientForm/PatientFormFrame'

function NoForm({ outcome }) {
  if (outcome === 'not_found') {
    return <p>Este paciente não existe ou o endereço está errado.</p>
  }

  return (
    <div role="alert">
      <LoadingFailure message="Não foi possível carregar o paciente." />
    </div>
  )
}

function EditPatient({ patientId }) {
  const loaded = useLoaderData()
  const { state } = useLocation()
  const [openedPatient, setOpenedPatient] = useState(null)

  if (!openedPatient && loaded.patient) setOpenedPatient(loaded.patient)

  return (
    <PatientFormFrame
      title="Editar paciente"
      backLink={
        <BackLink
          to={patientRecordPath(patientId)}
          cameFromThere={state?.openedFromRecord}
        >
          Voltar à ficha
        </BackLink>
      }
    >
      {openedPatient ? (
        <PatientForm
          patientId={patientId}
          openedDetails={openedPatient}
          submitLabel="Guardar alterações"
        />
      ) : (
        <NoForm outcome={loaded.outcome} />
      )}
    </PatientFormFrame>
  )
}

export function EditPatientPage() {
  const { id } = useParams()

  return <EditPatient key={id} patientId={id} />
}
