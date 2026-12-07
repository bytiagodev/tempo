import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

export function SignInPage() {
  return (
    <>
      <PageMetadata title={buildPageTitle('Entrar')} />
      <h1>Entrar</h1>
    </>
  )
}
