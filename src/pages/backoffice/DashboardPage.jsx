import { useLoaderData } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { useRevalidateWhileOpen } from '@/hooks/useRevalidateWhileOpen'
import { buildPageTitle } from '@/lib/pageTitle'
import { formatLisbonDay } from '@/lib/time'
import { PageHeading } from '@/pages/backoffice/PageHeading'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { NextAppointment } from '@/pages/backoffice/dashboard/NextAppointment'
import { StatusCounts } from '@/pages/backoffice/dashboard/StatusCounts'
import { TodayList } from '@/pages/backoffice/dashboard/TodayList'

function DashboardContent({ dashboard }) {
  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,48rem)_20rem]">
      <section
        aria-labelledby="proxima-consulta"
        className="lg:col-start-2 lg:row-start-1"
      >
        <h2 id="proxima-consulta" className="mb-3 font-bold">
          Próxima consulta
        </h2>
        <NextAppointment
          appointment={dashboard.next}
          showPhysiotherapist={dashboard.showPhysiotherapist}
        />
      </section>
      <section
        aria-labelledby="consultas-de-hoje"
        className="min-w-0 lg:col-start-1 lg:row-start-1"
      >
        <h2 id="consultas-de-hoje" className="mb-1 font-bold">
          Hoje
        </h2>
        <p className="mb-3 text-small text-ink-muted">
          {formatLisbonDay(dashboard.lisbonDay)}
        </p>
        <div className="mb-4">
          <StatusCounts counts={dashboard.counts} />
        </div>
        <TodayList
          appointments={dashboard.today}
          lisbonDay={dashboard.lisbonDay}
          showPhysiotherapist={dashboard.showPhysiotherapist}
        />
      </section>
    </div>
  )
}

export function DashboardPage() {
  const { dashboard } = useLoaderData()
  useRevalidateWhileOpen()

  return (
    <>
      <PageMetadata title={buildPageTitle('Painel')} />
      <PageHeading>Painel</PageHeading>
      {dashboard ? (
        <DashboardContent dashboard={dashboard} />
      ) : (
        <LoadingFailure message="Não foi possível carregar as consultas." />
      )}
    </>
  )
}
