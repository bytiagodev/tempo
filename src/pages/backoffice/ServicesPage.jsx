import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { PageHeading } from '@/pages/backoffice/PageHeading'

export function ServicesPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Serviços e preços')} />
      <PageHeading>Serviços e preços</PageHeading>
    </>
  )
}
