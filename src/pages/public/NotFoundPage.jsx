import { Link } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function NotFoundPage() {
  return (
    <>
      <PageMetadata
        title={buildPageTitle('Página não encontrada')}
        description="O endereço pode estar errado ou a página pode ter mudado de lugar."
      />
      <h1>Página não encontrada</h1>
      <p>O endereço pode estar errado ou a página pode ter mudado de lugar.</p>
      <Link to="/">Voltar ao início</Link>
    </>
  )
}
