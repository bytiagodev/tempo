import {
  isRouteErrorResponse,
  useLocation,
  useNavigate,
  useRouteError,
} from 'react-router'
import { Button } from '@/components/Button'
import { ButtonLink } from '@/components/ButtonLink'
import { Container } from '@/components/Container'
import { PageMetadata } from '@/components/PageMetadata'
import { refusalReasons } from '@/lib/backofficeGuard'
import { buildPageTitle } from '@/lib/pageTitle'
import { ErrorPage } from '@/pages/ErrorPage'

function AccessMessage({ title, children, actions }) {
  return (
    <main>
      <PageMetadata title={buildPageTitle(title)} />
      <Container className="pt-6 pb-16 sm:py-16">
        <h1 className="mb-4 font-display text-heading-1">{title}</h1>
        <p className="mb-6 max-w-reading text-lead">{children}</p>
        {actions}
      </Container>
    </main>
  )
}

function RetryAccessCheck() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()

  return (
    <AccessMessage
      title="Não foi possível verificar o seu acesso"
      actions={
        <Button onClick={() => navigate(pathname + search, { replace: true })}>
          Tentar de novo
        </Button>
      }
    >
      Verifique a ligação e tente de novo.
    </AccessMessage>
  )
}

export function BackofficeAccessError() {
  const error = useRouteError()
  const reason = isRouteErrorResponse(error) ? error.data?.reason : undefined

  if (reason === refusalReasons.adminOnly) {
    return (
      <AccessMessage
        title="Sem acesso a esta página"
        actions={<ButtonLink to="/gestao">Voltar ao Painel</ButtonLink>}
      >
        Só a Joana pode abrir esta página.
      </AccessMessage>
    )
  }

  if (reason === refusalReasons.notStaff) {
    return (
      <AccessMessage title="Sem acesso à gestão">
        Esta conta não tem acesso à gestão.
      </AccessMessage>
    )
  }

  if (reason === refusalReasons.checkFailed) return <RetryAccessCheck />

  return <ErrorPage />
}
