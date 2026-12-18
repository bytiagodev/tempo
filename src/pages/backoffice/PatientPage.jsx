import { useParams } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { PageHeading } from '@/pages/backoffice/PageHeading'

export function PatientPage() {
  const { id } = useParams()
  return (
    <>
      <PageMetadata title={buildPageTitle('Pacientes')} />
      <PageHeading>Paciente {id}</PageHeading>
    </>
  )
}
