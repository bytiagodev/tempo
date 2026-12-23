import { Form } from 'react-router'
import { Button } from '@/components/Button'
import { ButtonLink } from '@/components/ButtonLink'
import { Input } from '@/components/Input'
import {
  agendaPath,
  dayParameter,
  physiotherapistParameter,
} from '@/lib/agendaAddress'
import { classNames } from '@/lib/classNames'
import { addDaysToLisbonDay } from '@/lib/time'

const todayClasses =
  'aria-[current=date]:bg-accent aria-[current=date]:not-disabled:hover:bg-accent aria-[current=date]:not-disabled:hover:text-ink'

function DayLink({ lisbonDay, physiotherapistId, className, ...linkProps }) {
  return (
    <ButtonLink
      to={agendaPath({ lisbonDay, physiotherapistId })}
      preventScrollReset
      variant="secondary"
      density="backoffice"
      className={classNames('px-3 max-md:px-2.5', className)}
      {...linkProps}
    />
  )
}

function StepLabel({ full, short }) {
  return (
    <>
      <span className="md:hidden">{short}</span>
      <span className="max-md:hidden">{full}</span>
    </>
  )
}

export function AgendaToolbar({ lisbonDay, today, physiotherapistId }) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3 max-md:order-2 max-md:w-full max-md:gap-y-2">
      <nav aria-label="Mudar de dia" className="flex flex-wrap gap-2">
        <DayLink
          lisbonDay={addDaysToLisbonDay(lisbonDay, -1)}
          physiotherapistId={physiotherapistId}
          aria-label="Dia anterior"
        >
          <StepLabel full="Dia anterior" short="Anterior" />
        </DayLink>
        <DayLink
          physiotherapistId={physiotherapistId}
          aria-current={lisbonDay === today ? 'date' : undefined}
          className={todayClasses}
        >
          Hoje
        </DayLink>
        <DayLink
          lisbonDay={addDaysToLisbonDay(lisbonDay, 1)}
          physiotherapistId={physiotherapistId}
          aria-label="Dia seguinte"
        >
          <StepLabel full="Dia seguinte" short="Seguinte" />
        </DayLink>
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
        <Button type="submit" variant="secondary" density="backoffice">
          Ir
        </Button>
      </Form>
    </div>
  )
}
