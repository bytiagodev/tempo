import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function TimeOffPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Ausências')} />
      <h1>Ausências</h1>
    </>
  )
}
