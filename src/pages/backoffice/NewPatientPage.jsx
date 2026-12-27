import { useLocation } from 'react-router'
import { PatientForm } from '@/pages/backoffice/patientForm/PatientForm'
import { PatientFormFrame } from '@/pages/backoffice/patientForm/PatientFormFrame'
import { BackToList } from '@/pages/backoffice/patientRecord/BackToList'

export function NewPatientPage() {
  const { key } = useLocation()

  return (
    <PatientFormFrame title="Novo paciente" backLink={<BackToList />}>
      <PatientForm key={key} submitLabel="Criar paciente" />
    </PatientFormFrame>
  )
}
