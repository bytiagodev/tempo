import { useState } from 'react'
import { Link, useLoaderData, useRevalidator } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { workingHoursPath } from '@/lib/workingHoursLoader'
import { agendaChoiceClasses } from '@/pages/backoffice/agenda/agendaChoiceClasses'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { PageHeading } from '@/pages/backoffice/PageHeading'
import { WeekEditor } from '@/pages/backoffice/workingHours/WeekEditor'

function PhysiotherapistLinks({ physiotherapists, chosenId }) {
  return (
    <nav aria-label="Fisioterapeuta" className="mb-4">
      <ul className="flex flex-wrap gap-2">
        {physiotherapists.map(({ id, full_name: name }) => (
          <li key={id}>
            <Link
              to={workingHoursPath(id)}
              aria-current={id === chosenId ? 'true' : undefined}
              className={agendaChoiceClasses}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function ChosenWeek({ physiotherapists, physiotherapist, week }) {
  const revalidator = useRevalidator()
  const [replacedWeek, setReplacedWeek] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)

  if (replacedWeek && replacedWeek !== week) {
    setReplacedWeek(null)
    setReloadCount(reloadCount + 1)
  }

  function showCurrent() {
    setReplacedWeek(week)
    revalidator.revalidate()
  }

  return (
    <>
      {physiotherapists.length > 1 && (
        <PhysiotherapistLinks
          physiotherapists={physiotherapists}
          chosenId={physiotherapist.id}
        />
      )}
      <WeekEditor
        key={`${physiotherapist.id}:${reloadCount}`}
        physiotherapistId={physiotherapist.id}
        openedWeek={week}
        onShowCurrent={showCurrent}
      />
    </>
  )
}

function Content() {
  const loaded = useLoaderData()

  if (loaded.outcome === 'loaded') return <ChosenWeek {...loaded} />
  if (loaded.outcome === 'no_physiotherapist') {
    return <p>Não há fisioterapeutas ativos.</p>
  }

  return (
    <div role="alert">
      <LoadingFailure message="Não foi possível carregar o horário." />
    </div>
  )
}

export function WorkingHoursPage() {
  return (
    <div className="max-w-3xl text-body-ui">
      <PageMetadata title={buildPageTitle('Horário')} />
      <PageHeading className="mb-1">Horário</PageHeading>
      <p className="mb-4 text-ink-muted">
        As alterações valem logo para a marcação online.
      </p>
      <Content />
    </div>
  )
}
