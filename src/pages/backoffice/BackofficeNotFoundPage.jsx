import { ButtonLink } from '@/components/ButtonLink'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { backofficePath } from '@/lib/returnAddress'
import { PageHeading } from '@/pages/backoffice/PageHeading'

export function BackofficeNotFoundPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Página não encontrada')} />
      <PageHeading>Página não encontrada</PageHeading>
      <p className="mb-6 max-w-reading">Esta página da gestão não existe.</p>
      <ButtonLink to={backofficePath}>Voltar ao Painel</ButtonLink>
    </>
  )
}
