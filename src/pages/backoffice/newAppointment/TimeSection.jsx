import { Button } from '@/components/Button'
import { dayTitle } from '@/lib/agendaTexts'
import { formatLisbonTime } from '@/lib/time'
import { ChoiceSection } from '@/pages/backoffice/newAppointment/ChoiceSection'
import { DayPicker } from '@/pages/backoffice/newAppointment/DayPicker'
import { TimeGrid } from '@/pages/backoffice/newAppointment/TimeGrid'

function NoFreeTime({ availability, nextFreeDay, today }) {
  const { lisbonDay, lastLoadedDay, chooseDay } = availability

  if (nextFreeDay) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p>Sem horas livres neste dia.</p>
        <Button
          variant="secondary"
          density="backoffice"
          onClick={() => chooseDay(nextFreeDay)}
        >
          Ver {dayTitle(nextFreeDay, today)}
        </Button>
      </div>
    )
  }

  return (
    <p>
      {lastLoadedDay > lisbonDay
        ? `Sem horas livres neste dia nem até ${dayTitle(lastLoadedDay, today)}.`
        : 'Sem horas livres neste dia.'}
    </p>
  )
}

function TimesFailure({ availability }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p>Não foi possível carregar as horas livres.</p>
      <Button
        variant="secondary"
        density="backoffice"
        onClick={availability.reload}
      >
        Tentar de novo
      </Button>
    </div>
  )
}

function Times({ availability, times, today, chosenSlot, onChoose }) {
  if (availability.status === 'loading') return null
  if (availability.status === 'failed') {
    return <TimesFailure availability={availability} />
  }
  if (!times) return <p>Escolha o serviço para ver as horas livres.</p>
  if (times.slots.length === 0) {
    return (
      <NoFreeTime
        availability={availability}
        nextFreeDay={times.nextFreeDay}
        today={today}
      />
    )
  }

  return (
    <TimeGrid slots={times.slots} chosenSlot={chosenSlot} onChoose={onChoose} />
  )
}

export function TimeSection({
  sectionRef,
  error,
  availability,
  deskDays,
  times,
  chosenSlot,
  lostSlot,
  onChoose,
}) {
  const today = deskDays.firstDay

  return (
    <ChoiceSection sectionRef={sectionRef} title="Dia e hora" error={error}>
      <DayPicker
        lisbonDay={availability.lisbonDay}
        firstDay={deskDays.firstDay}
        lastDay={deskDays.lastDay}
        onChoose={availability.chooseDay}
      />
      <p aria-live="polite" className="font-bold first-letter:uppercase">
        {dayTitle(availability.lisbonDay, today)}
      </p>
      <p role="status" className="font-bold text-danger empty:hidden">
        {lostSlot &&
          `A hora escolhida (${formatLisbonTime(lostSlot)}) não está livre. Escolha outra.`}
      </p>
      <p role="status" className="empty:sr-only">
        {availability.status === 'loading' && 'A carregar as horas.'}
      </p>
      <div aria-busy={availability.isLoading}>
        <Times
          availability={availability}
          times={times}
          today={today}
          chosenSlot={chosenSlot}
          onChoose={onChoose}
        />
      </div>
    </ChoiceSection>
  )
}
