import { Button } from '@/components/Button'
import { ButtonLink } from '@/components/ButtonLink'
import { Container } from '@/components/Container'
import { DemoBar } from '@/components/DemoBar'
import { PageMetadata } from '@/components/PageMetadata'
import { PhoneLink } from '@/components/PhoneLink'
import { buildPageTitle } from '@/lib/pageTitle'

function reloadPage() {
  window.location.reload()
}

export function ErrorPage() {
  return (
    <>
      <DemoBar />
      <main>
        <PageMetadata title={buildPageTitle('Algo correu mal')} />
        <Container className="pt-6 pb-16 sm:py-16">
          <h1 className="mb-4 font-display text-heading-1">
            Não foi possível mostrar a página
          </h1>
          <p className="mb-6 max-w-reading text-lead">
            A Tempo pode ter sido atualizada enquanto esta página estava aberta.
            Tente de novo para ver a versão mais recente. Se o problema
            continuar, ligue para o <PhoneLink showsNumber />.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Button onClick={reloadPage}>Tentar de novo</Button>
            <ButtonLink href="/" variant="secondary">
              Voltar ao início
            </ButtonLink>
          </div>
        </Container>
      </main>
    </>
  )
}
