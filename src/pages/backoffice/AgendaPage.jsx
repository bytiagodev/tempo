import {
  useLoaderData,
  useLocation,
  useNavigation,
  useSearchParams,
} from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { useAppointmentPanel } from '@/hooks/useAppointmentPanel'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useRevalidateWhileOpen } from '@/hooks/useRevalidateWhileOpen'
import { useStatusChange } from '@/hooks/useStatusChange'
import { selectPeople } from '@/lib/agenda'
import {
  dayParameter,
  dayView,
  physiotherapistParameter,
  weekView,
} from '@/lib/agendaAddress'
import { dayTitle } from '@/lib/agendaTexts'
import { personWeek, selectWeekPerson, weekRange } from '@/lib/agendaWeek'
import { buildPageTitle } from '@/lib/pageTitle'
import { addDaysToLisbonDay, formatLisbonDayRange } from '@/lib/time'
import { AgendaToolbar } from '@/pages/backoffice/agenda/AgendaToolbar'
import { AppointmentNotices } from '@/pages/backoffice/agenda/AppointmentNotices'
import { AppointmentPanel } from '@/pages/backoffice/agenda/AppointmentPanel'
import { DayContent } from '@/pages/backoffice/agenda/DayContent'
import { PhysiotherapistFilter } from '@/pages/backoffice/agenda/PhysiotherapistFilter'
import { ViewSwitch } from '@/pages/backoffice/agenda/ViewSwitch'
import { WeekContent } from '@/pages/backoffice/agenda/WeekContent'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { PageHeading } from '@/pages/backoffice/PageHeading'

const weekFitsQuery = '(min-width: 64rem)'

function weekTitle(days, lisbonDay, today) {
  const { firstDay } = weekRange(lisbonDay)
  const lastDay = days?.at(-1).lisbonDay ?? addDaysToLisbonDay(firstDay, 5)

  return formatLisbonDayRange(firstDay, lastDay, today)
}

function presentDay({ agenda, lisbonDay, today }, requestedId) {
  const selection = agenda && selectPeople(agenda, requestedId)

  return {
    title: dayTitle(lisbonDay, today),
    physiotherapistId: agenda ? selection.chosenId : requestedId,
    filter: agenda?.people.length > 1 && {
      people: agenda.people,
      chosenId: selection.chosenId,
      offerEveryone: true,
    },
    content: agenda && (
      <DayContent agenda={agenda} shownPeople={selection.shownPeople} />
    ),
  }
}

function presentWeek({ week, lisbonDay, today }, requestedId) {
  const selection = week && selectWeekPerson(week, requestedId)
  const person = selection?.person
  const days = person && personWeek(week, person)
  const physiotherapistId = week ? selection.chosenId : requestedId

  return {
    title: weekTitle(days, lisbonDay, today),
    physiotherapistId,
    filter: week?.people.length > 1 && {
      people: week.people,
      chosenId: person.id,
      offerEveryone: false,
    },
    onlyPerson: week?.people.length === 1 && person.name,
    inactive: person?.active === false,
    content: week && days && (
      <WeekContent
        days={days}
        personName={person.name}
        today={today}
        physiotherapistId={physiotherapistId}
      />
    ),
  }
}

function announcementFor(state, openId) {
  if (state?.justBooked === openId) return 'Consulta marcada.'
  if (state?.justMoved === openId) return 'Consulta remarcada.'
  return undefined
}

export function AgendaPage() {
  const data = useLoaderData()
  const { agenda, lisbonDay, today, view } = data
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const { state } = useLocation()
  const weekFits = useMediaQuery(weekFitsQuery)
  const panel = useAppointmentPanel(data)
  const openId = panel.appointment?.id ?? null
  const statusChange = useStatusChange(openId)
  useRevalidateWhileOpen()

  const requestedId = searchParams.get(physiotherapistParameter)
  const shownView = weekFits && view === weekView ? weekView : dayView
  const present = shownView === weekView ? presentWeek : presentDay
  const shown = present(data, requestedId)

  return (
    <div className="max-w-content">
      <PageMetadata title={buildPageTitle('Agenda')} />
      <div className="flex flex-col gap-4 max-md:-mt-2 max-md:flex-row max-md:flex-wrap max-md:items-baseline max-md:gap-x-3 max-md:gap-y-2">
        <div className="flex items-center justify-between gap-4 max-md:contents">
          <PageHeading className="">Agenda</PageHeading>
          {weekFits && (
            <ViewSwitch
              shownView={shownView}
              lisbonDay={searchParams.has(dayParameter) ? lisbonDay : undefined}
              physiotherapistId={requestedId}
            />
          )}
        </div>
        <AgendaToolbar
          shownView={shownView}
          view={view}
          lisbonDay={lisbonDay}
          today={today}
          physiotherapistId={shown.physiotherapistId}
          shownPhysiotherapistId={
            shown.filter?.chosenId ?? shown.physiotherapistId
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border pb-3 max-md:contents">
          <div className="max-md:order-1">
            <h2 aria-live="polite" className="font-bold max-md:text-small">
              {shown.title}
            </h2>
            {shown.onlyPerson && <p>{shown.onlyPerson}</p>}
            {shown.inactive && (
              <p className="text-small text-ink-muted">Já não está ativo</p>
            )}
          </div>
          {shown.filter && (
            <PhysiotherapistFilter
              lisbonDay={lisbonDay}
              view={view}
              {...shown.filter}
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
          <AppointmentNotices
            agendaData={data}
            openId={openId}
            isMissing={panel.isMissing}
            result={statusChange.result}
          />
          {agenda ? (
            shown.content
          ) : (
            <LoadingFailure message="Não foi possível carregar a agenda." />
          )}
        </div>
      </div>
      {panel.appointment && (
        <AppointmentPanel
          key={openId}
          appointment={panel.appointment}
          today={today}
          agenda={{ view, physiotherapistId: requestedId }}
          statusChange={statusChange}
          announcement={announcementFor(state, openId)}
          onClose={panel.closePanel}
        />
      )}
    </div>
  )
}
