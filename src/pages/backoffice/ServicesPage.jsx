import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function ServicesPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Serviços e preços')} />
      <h1>Serviços e preços</h1>
    </>
  )
}
