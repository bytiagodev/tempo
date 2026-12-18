import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { PageHeading } from '@/pages/backoffice/PageHeading'

export function AgendaPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Agenda')} />
      <PageHeading>Agenda</PageHeading>
    </>
  )
}
