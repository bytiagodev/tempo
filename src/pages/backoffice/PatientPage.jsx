import { useParams } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function PatientPage() {
  const { id } = useParams()
  return (
    <>
      <PageMetadata title={buildPageTitle('Pacientes')} />
      <h1>Paciente {id}</h1>
    </>
  )
}
