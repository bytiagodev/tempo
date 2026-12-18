import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { PageHeading } from '@/pages/backoffice/PageHeading'

export function DashboardPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Painel')} />
      <PageHeading>Painel</PageHeading>
    </>
  )
}
