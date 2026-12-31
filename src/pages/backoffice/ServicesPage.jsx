import { useFetchers, useLoaderData } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { useHeldNavigation } from '@/hooks/useHeldNavigation'
import { buildPageTitle } from '@/lib/pageTitle'
import { serviceSavePath } from '@/lib/serviceAction'
import { isLastBookableService } from '@/lib/serviceForm'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { PageHeading } from '@/pages/backoffice/PageHeading'
import { ServiceEditor } from '@/pages/backoffice/services/ServiceEditor'

function Content() {
  const loaded = useLoaderData()

  if (loaded.outcome !== 'loaded') {
    return (
      <div role="alert">
        <LoadingFailure message="Não foi possível carregar os serviços." />
      </div>
    )
  }

  if (loaded.services.length === 0) {
    return <p className="text-ink-muted">Não há serviços registados.</p>
  }

  return (
    <ul className="divide-y divide-border border-y border-border">
      {loaded.services.map((service) => (
        <ServiceEditor
          key={service.id}
          service={service}
          isLastBookable={isLastBookableService(service, loaded.services)}
        />
      ))}
    </ul>
  )
}

export function ServicesPage() {
  const isSaving = useFetchers().some(
    ({ formAction }) => formAction === serviceSavePath,
  )
  useHeldNavigation(isSaving)

  return (
    <div className="max-w-3xl text-body-ui">
      <PageMetadata title={buildPageTitle('Serviços e preços')} />
      <PageHeading className="mb-1">Serviços e preços</PageHeading>
      <p className="mb-2 text-ink-muted">
        As alterações valem logo para o site e para a marcação online. As
        consultas já marcadas mantêm o horário.
      </p>
      <p className="mb-4">
        Nesta demonstração, os nomes e as descrições não podem ser alterados.
      </p>
      <Content />
    </div>
  )
}
