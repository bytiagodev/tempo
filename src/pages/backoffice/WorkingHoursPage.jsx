import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function WorkingHoursPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Horário')} />
      <h1>Horário</h1>
    </>
  )
}
