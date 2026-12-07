import { ButtonLink } from '@/components/ButtonLink'
import { Container } from '@/components/Container'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function NotFoundPage() {
  return (
    <Container className="pt-6 pb-12 sm:py-16">
      <PageMetadata
        title={buildPageTitle('Página não encontrada')}
        description="O endereço pode estar errado ou a página pode ter mudado de lugar."
      />
      <h1 className="mb-4 font-serif text-heading-1 font-semibold">
        Página não encontrada
      </h1>
      <p className="mb-6 max-w-reading text-lead">
        O endereço pode estar errado ou a página pode ter mudado de lugar.
      </p>
      <ButtonLink to="/">Voltar ao início</ButtonLink>
    </Container>
  )
}
