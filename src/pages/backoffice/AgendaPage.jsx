import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function AgendaPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Agenda')} />
      <h1>Agenda</h1>
    </>
  )
}
