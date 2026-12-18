import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { PageHeading } from '@/pages/backoffice/PageHeading'

export function WorkingHoursPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Horário')} />
      <PageHeading>Horário</PageHeading>
    </>
  )
}
