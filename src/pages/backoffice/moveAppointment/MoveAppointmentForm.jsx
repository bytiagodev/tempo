import { useRef, useState } from 'react'
import { Button } from '@/components/Button'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { useDeskAvailability } from '@/hooks/useDeskAvailability'
import { useMoveRequest } from '@/hooks/useMoveRequest'
import {
  deskPhysiotherapistChoices,
  deskWindow,
  firstPhysiotherapistChoiceId,
} from '@/lib/deskBooking'
import { findMoveTimes, notMovableText } from '@/lib/moveAppointment'
import { lisbonDayOf } from '@/lib/time'
import { CallPatientNotice } from '@/pages/backoffice/agenda/CallPatientNotice'
import { MoveRefusal } from '@/pages/backoffice/moveAppointment/MoveRefusal'
import { MoveSummary } from '@/pages/backoffice/moveAppointment/MoveSummary'
import { NotMovable } from '@/pages/backoffice/moveAppointment/NotMovable'
import { ChoiceSection } from '@/pages/backoffice/newAppointment/ChoiceSection'
import { RadioChoice } from '@/pages/backoffice/newAppointment/RadioChoice'
import { TimeSection } from '@/pages/backoffice/newAppointment/TimeSection'

function useMoveChoices({ appointment, availability, currentTime }) {
  const { rows, lisbonDay, status } = availability
  const [physiotherapistId, setPhysiotherapistId] = useState(() =>
    firstPhysiotherapistChoiceId(
      rows.physiotherapists,
      appointment.physiotherapistId,
    ),
  )
  const [pickedSlot, setPickedSlot] = useState()

  const physiotherapistChoices = deskPhysiotherapistChoices(
    rows.physiotherapists,
  )
  const physiotherapist = physiotherapistChoices.find(
    ({ id }) => id === physiotherapistId,
  )
  const times =
    status === 'ready' && appointment && physiotherapist
      ? findMoveTimes({
          appointment,
          physiotherapist,
          rows,
          lisbonDay,
          now: currentTime,
        })
      : null
  const slotOfDay =
    pickedSlot && lisbonDayOf(pickedSlot) === lisbonDay ? pickedSlot : undefined
  const slot = times?.slots.includes(slotOfDay) ? slotOfDay : undefined

  return {
    physiotherapistChoices,
    physiotherapist,
    setPhysiotherapistId,
    times,
    slot,
    lostSlot: times && !slot ? slotOfDay : undefined,
    setPickedSlot,
  }
}

function focusFirstTime(section) {
  const control =
    section.querySelector('input[type=radio]') ?? section.querySelector('input')

  control?.focus()
}

export function MoveAppointmentForm({ firstLoaded, appointmentPathOf }) {
  const availability = useDeskAvailability(firstLoaded)
  const request = useMoveRequest(firstLoaded.appointment, availability.reload)
  const currentTime = useCurrentTime()
  const { appointment } = request
  const choices = useMoveChoices({
    appointment: appointment ?? firstLoaded.appointment,
    availability,
    currentTime,
  })
  const [wasPressed, setWasPressed] = useState(false)
  const timeRef = useRef(null)
  const deskDays = deskWindow(currentTime)
  const { slot, physiotherapist } = choices
  const reason = notMovableText(appointment, currentTime)

  if (reason && !request.isSending) {
    return (
      <NotMovable
        appointment={appointment}
        reason={reason}
        refusal={request.refusal}
        appointmentPath={appointment && appointmentPathOf(appointment)}
        today={deskDays.firstDay}
      />
    )
  }

  function confirm(event) {
    event.preventDefault()
    if (request.isSending) return

    setWasPressed(true)
    if (!slot) {
      focusFirstTime(timeRef.current)
      return
    }

    request.send({
      appointmentId: appointment.id,
      expectedStart: appointment.startsAt,
      expectedPhysiotherapistId: appointment.physiotherapistId,
      appointmentStart: slot,
      physiotherapistId: physiotherapist.id,
    })
  }

  function dismissRefusalBefore(change) {
    return (value) => {
      request.dismissRefusal()
      change(value)
    }
  }

  return (
    <form
      noValidate
      onSubmit={confirm}
      onChange={request.dismissRefusal}
      className="grid gap-x-12 gap-y-6 text-body-ui lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <p className="wrap-anywhere">
          <strong className="block text-lead">{appointment.patientName}</strong>
          {appointment.serviceName}, {appointment.durationMinutes} min
        </p>
        {choices.physiotherapistChoices.length > 1 && (
          <ChoiceSection title="Fisioterapeuta">
            <div className="flex flex-wrap gap-2">
              {choices.physiotherapistChoices.map(
                ({ id, full_name: fullName }) => (
                  <RadioChoice
                    key={id}
                    name="fisioterapeuta"
                    value={id}
                    checked={id === physiotherapist?.id}
                    onChange={() => choices.setPhysiotherapistId(id)}
                    className="px-3"
                  >
                    {fullName}
                  </RadioChoice>
                ),
              )}
            </div>
          </ChoiceSection>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <TimeSection
          sectionRef={timeRef}
          error={wasPressed && !slot ? 'Escolha a hora.' : undefined}
          availability={{
            ...availability,
            chooseDay: dismissRefusalBefore(availability.chooseDay),
          }}
          deskDays={deskDays}
          times={choices.times}
          chosenSlot={slot}
          lostSlot={
            request.refusal?.outcome === 'slot_unavailable'
              ? undefined
              : choices.lostSlot
          }
          onChoose={choices.setPickedSlot}
        />
        <div className="flex flex-col gap-4 border-t border-border pt-4">
          <MoveSummary
            appointment={appointment}
            physiotherapist={physiotherapist}
            slot={slot}
            today={deskDays.firstDay}
          />
          <CallPatientNotice phone={appointment.patientPhone}>
            A Tempo não avisa o paciente da mudança.
          </CallPatientNotice>
          <MoveRefusal refusal={request.refusal} />
          <Button
            type="submit"
            density="backoffice"
            loading={request.isSending}
            loadingLabel="A remarcar"
            className="min-h-12 sm:self-start sm:px-8"
          >
            Remarcar consulta
          </Button>
        </div>
      </div>
    </form>
  )
}
