import { Form } from 'react-router'
import { Button } from '@/components/Button'
import { ButtonLink } from '@/components/ButtonLink'
import { Input } from '@/components/Input'
import {
  agendaPath,
  dayParameter,
  newAppointmentPath,
  physiotherapistParameter,
  viewParameter,
  weekView,
} from '@/lib/agendaAddress'
import { weekRange } from '@/lib/agendaWeek'
import { classNames } from '@/lib/classNames'
import { addDaysToLisbonDay } from '@/lib/time'
import { ResponsiveLabel } from '@/pages/backoffice/agenda/ResponsiveLabel'

const todayClasses =
  'aria-[current=date]:bg-accent aria-[current=date]:not-disabled:hover:bg-accent aria-[current=date]:not-disabled:hover:text-ink'

const steps = {
  dia: {
    fullLabelsFrom: 'md',
    navigation: 'Mudar de dia',
    previous: 'Dia anterior',
    current: 'Hoje',
    next: 'Dia seguinte',
    dayCount: 1,
  },
  semana: {
    fullLabelsFrom: 'xl',
    navigation: 'Mudar de semana',
    previous: 'Semana anterior',
    current: 'Esta semana',
    next: 'Semana seguinte',
    dayCount: 7,
  },
}

function StepLink({ address, className, ...linkProps }) {
  return (
    <ButtonLink
      to={agendaPath(address)}
      preventScrollReset
      variant="secondary"
      density="backoffice"
      className={classNames('px-3 max-md:px-2.5', className)}
      {...linkProps}
    />
  )
}

function showsToday(shownView, lisbonDay, today) {
  if (shownView !== weekView) return lisbonDay === today

  return weekRange(lisbonDay).firstDay === weekRange(today).firstDay
}

export function AgendaToolbar({
  shownView,
  view,
  lisbonDay,
  today,
  physiotherapistId,
  shownPhysiotherapistId,
}) {
  const step = steps[shownView]
  const addressOf = (day) => ({ lisbonDay: day, physiotherapistId, view })

  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3 max-md:order-2 max-md:w-full max-md:gap-x-3 max-md:gap-y-2">
      <nav aria-label={step.navigation} className="flex flex-wrap gap-2">
        <StepLink
          address={addressOf(addDaysToLisbonDay(lisbonDay, -step.dayCount))}
          aria-label={step.previous}
        >
          <ResponsiveLabel
            full={step.previous}
            short="Anterior"
            fullFrom={step.fullLabelsFrom}
          />
        </StepLink>
        <StepLink
          address={addressOf()}
          aria-current={
            showsToday(shownView, lisbonDay, today) ? 'date' : undefined
          }
          className={todayClasses}
        >
          {step.current}
        </StepLink>
        <StepLink
          address={addressOf(addDaysToLisbonDay(lisbonDay, step.dayCount))}
          aria-label={step.next}
        >
          <ResponsiveLabel
            full={step.next}
            short="Seguinte"
            fullFrom={step.fullLabelsFrom}
          />
        </StepLink>
      </nav>
      <Form
        action="/gestao/agenda"
        preventScrollReset
        className="flex items-end gap-2"
      >
        <label className="flex flex-col gap-1 text-small font-bold">
          <span className="max-md:sr-only">Ir para o dia</span>
          <Input
            key={lisbonDay}
            type="date"
            name={dayParameter}
            defaultValue={lisbonDay}
            required
            density="backoffice"
            className="w-44 font-normal"
          />
        </label>
        {physiotherapistId && (
          <input
            type="hidden"
            name={physiotherapistParameter}
            value={physiotherapistId}
          />
        )}
        {view === weekView && (
          <input type="hidden" name={viewParameter} value={view} />
        )}
        <Button type="submit" variant="secondary" density="backoffice">
          Ir
        </Button>
      </Form>
      <ButtonLink
        to={newAppointmentPath({
          lisbonDay,
          physiotherapistId: shownPhysiotherapistId,
        })}
        state={{ agenda: { lisbonDay, physiotherapistId, view } }}
        aria-label="Marcar consulta"
        density="backoffice"
        className="ml-auto"
      >
        <ResponsiveLabel full="Marcar consulta" short="Marcar" fullFrom="md" />
      </ButtonLink>
    </div>
  )
}
