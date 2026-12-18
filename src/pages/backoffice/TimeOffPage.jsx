import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { PageHeading } from '@/pages/backoffice/PageHeading'

export function TimeOffPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Ausências')} />
      <PageHeading>Ausências</PageHeading>
    </>
  )
}
