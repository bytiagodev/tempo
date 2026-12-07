import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function DashboardPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Painel')} />
      <h1>Painel</h1>
    </>
  )
}
