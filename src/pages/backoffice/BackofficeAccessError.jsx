import {
  isRouteErrorResponse,
  useLocation,
  useNavigate,
  useRouteError,
} from 'react-router'
import { Button } from '@/components/Button'
import { ButtonLink } from '@/components/ButtonLink'
import { PageMetadata } from '@/components/PageMetadata'
import { refusalReasons } from '@/lib/backofficeGuard'
import { buildPageTitle } from '@/lib/pageTitle'
import { backofficePath } from '@/lib/returnAddress'
import { BackofficeFrame } from '@/pages/backoffice/BackofficeFrame'
import { PageHeading } from '@/pages/backoffice/PageHeading'
import { ErrorPage } from '@/pages/ErrorPage'

function AccessMessage({ title, children, actions }) {
  return (
    <>
      <PageMetadata title={buildPageTitle(title)} />
      <PageHeading>{title}</PageHeading>
      <p className="mb-6 max-w-reading">{children}</p>
      {actions}
    </>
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

function AdminOnlyMessage() {
  return (
    <AccessMessage
      title="Sem acesso a esta página"
      actions={<ButtonLink to={backofficePath}>Voltar ao Painel</ButtonLink>}
    >
      Só a Joana pode abrir esta página.
    </AccessMessage>
  )
}

function NotStaffMessage() {
  return (
    <AccessMessage title="Sem acesso à gestão">
      Esta conta não tem acesso à gestão.
    </AccessMessage>
  )
}

const refusalPages = {
  [refusalReasons.adminOnly]: AdminOnlyMessage,
  [refusalReasons.notStaff]: NotStaffMessage,
  [refusalReasons.checkFailed]: RetryAccessCheck,
}

export function BackofficeAccessError() {
  const error = useRouteError()
  const refusal = isRouteErrorResponse(error) ? error.data : undefined
  const RefusalPage = Object.hasOwn(refusalPages, refusal?.reason)
    ? refusalPages[refusal.reason]
    : null

  if (!RefusalPage) return <ErrorPage />

  return (
    <BackofficeFrame staff={refusal.staff ?? null}>
      <RefusalPage />
    </BackofficeFrame>
  )
}
