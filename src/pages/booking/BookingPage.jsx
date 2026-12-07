import { ButtonLink } from '@/components/ButtonLink'
import { Container } from '@/components/Container'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function BookingPage() {
  return (
    <Container className="pt-6 pb-12 sm:py-16">
      <PageMetadata
        title={buildPageTitle('Marcar consulta')}
        description="A marcação online da Tempo Fisioterapia, nos Carvalhos, ainda está em construção."
      />
      <h1 className="mb-4 font-serif text-heading-1 font-semibold">
        Marcar consulta
      </h1>
      <p className="mb-6 max-w-reading text-lead">
        A marcação online ainda está em construção.
      </p>
      <ButtonLink to="/">Voltar ao início</ButtonLink>
    </Container>
  )
}
