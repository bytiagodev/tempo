import { useLoaderData, useNavigation, useSearchParams } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { useRevalidateWhileOpen } from '@/hooks/useRevalidateWhileOpen'
import { selectPeople } from '@/lib/agenda'
import { physiotherapistParameter } from '@/lib/agendaAddress'
import { columnTemplate, layoutDay } from '@/lib/agendaLayout'
import { absenceText } from '@/lib/agendaTexts'
import { classNames } from '@/lib/classNames'
import { buildPageTitle } from '@/lib/pageTitle'
import { formatLisbonDay, formatLisbonDayWithYear } from '@/lib/time'
import { AgendaToolbar } from '@/pages/backoffice/agenda/AgendaToolbar'
import { DayTimeline } from '@/pages/backoffice/agenda/DayTimeline'
import { PeopleHeader } from '@/pages/backoffice/agenda/PeopleHeader'
import { PhysiotherapistFilter } from '@/pages/backoffice/agenda/PhysiotherapistFilter'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { PageHeading } from '@/pages/backoffice/PageHeading'

function dayTitle(lisbonDay, today) {
  const sameYear = lisbonDay.slice(0, 4) === today.slice(0, 4)

  return sameYear
    ? formatLisbonDay(lisbonDay)
    : formatLisbonDayWithYear(lisbonDay)
}

function ClosedNotice({ clinicAbsences }) {
  const reasons = [
    ...new Set(clinicAbsences.map((absence) => absence.reason).filter(Boolean)),
  ]

  return (
    <div className="max-w-reading bg-background-alt p-4">
      <p className="font-bold">A clínica está fechada neste dia.</p>
      {reasons.map((reason) => (
        <p key={reason} className="text-small">
          {reason}
        </p>
      ))}
    </div>
  )
}

function DayContent({ agenda, shownPeople }) {
  const appointmentCount = shownPeople.reduce(
    (count, person) => count + person.appointments.length,
    0,
  )
  const layout = layoutDay(shownPeople)
  const showDay = layout && !(agenda.closed && appointmentCount === 0)
  const partialClosures = agenda.closed ? [] : agenda.clinicAbsences

  return (
    <div className="flex flex-col gap-4">
      {agenda.closed && <ClosedNotice clinicAbsences={agenda.clinicAbsences} />}
      {!agenda.closed && appointmentCount === 0 && (
        <p>Sem consultas neste dia.</p>
      )}
      {partialClosures.map((absence) => (
        <p
          key={absence.start}
          className="max-w-reading bg-background-alt px-4 py-2 font-bold"
        >
          {absenceText(absence)}
        </p>
      ))}
      {showDay && (
        <div
          style={{ '--columns': columnTemplate(layout.columns) }}
          className={classNames(
            'flex flex-col gap-2',
            shownPeople.length === 1 && 'max-w-3xl',
          )}
        >
          <PeopleHeader columns={layout.columns} />
          <DayTimeline layout={layout} showName={shownPeople.length > 1} />
        </div>
      )}
      {!layout && !agenda.closed && (
        <PeopleHeader
          columns={shownPeople.map((person) => ({
            person,
            columnLines: [],
          }))}
        />
      )}
    </div>
  )
}

export function AgendaPage() {
  const { agenda, lisbonDay, today } = useLoaderData()
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  useRevalidateWhileOpen()

  const requestedId = searchParams.get(physiotherapistParameter)
  const selection = agenda && selectPeople(agenda, requestedId)
  const physiotherapistId = agenda ? selection.chosenId : requestedId

  return (
    <div className="max-w-content">
      <PageMetadata title={buildPageTitle('Agenda')} />
      <div className="flex flex-col gap-4 max-md:-mt-2 max-md:flex-row max-md:flex-wrap max-md:items-baseline max-md:gap-x-3 max-md:gap-y-2">
        <PageHeading className="">Agenda</PageHeading>
        <AgendaToolbar
          lisbonDay={lisbonDay}
          today={today}
          physiotherapistId={physiotherapistId}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border pb-3 max-md:contents">
          <h2
            aria-live="polite"
            className="font-bold max-md:order-1 max-md:text-small"
          >
            {dayTitle(lisbonDay, today)}
          </h2>
          {agenda && agenda.people.length > 1 && (
            <PhysiotherapistFilter
              lisbonDay={lisbonDay}
              people={agenda.people}
              chosenId={selection.chosenId}
            />
          )}
        </div>
        <p role="status" className="sr-only">
          {navigation.state === 'loading' ? 'A carregar' : ''}
        </p>
        <div
          aria-busy={navigation.state === 'loading'}
          className="max-md:order-4 max-md:w-full max-md:border-t max-md:border-border max-md:pt-2"
        >
          {agenda ? (
            <DayContent agenda={agenda} shownPeople={selection.shownPeople} />
          ) : (
            <LoadingFailure message="Não foi possível carregar a agenda." />
          )}
        </div>
      </div>
    </div>
  )
}
