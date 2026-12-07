import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function BookingPage() {
  return (
    <>
      <PageMetadata
        title={buildPageTitle('Marcar consulta')}
        description="Marque uma consulta na Tempo Fisioterapia, em Carvalhos, Vila Nova de Gaia."
      />
      <h1>Marcar consulta</h1>
    </>
  )
}
