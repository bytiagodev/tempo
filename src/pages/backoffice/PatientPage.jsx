import { useParams } from 'react-router'

export function PatientPage() {
  const { id } = useParams()
  return <h1>Paciente {id}</h1>
}
