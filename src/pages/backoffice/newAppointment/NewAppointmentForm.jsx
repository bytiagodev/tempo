import { useRef, useState } from 'react'
import { useWatch } from 'react-hook-form'
import { useSearchParams } from 'react-router'
import { Button } from '@/components/Button'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { useDeskAvailability } from '@/hooks/useDeskAvailability'
import { useDeskBookingRequest } from '@/hooks/useDeskBookingRequest'
import { usePatientChoice } from '@/hooks/usePatientChoice'
import { usePatientSearch } from '@/hooks/usePatientSearch'
import { physiotherapistParameter } from '@/lib/agendaAddress'
import {
  deskPhysiotherapistChoices,
  deskWindow,
  findDeskTimes,
  firstPhysiotherapistChoiceId,
} from '@/lib/deskBooking'
import { lisbonDayOf } from '@/lib/time'
import { BookingRefusal } from '@/pages/backoffice/newAppointment/BookingRefusal'
import { BookingSummary } from '@/pages/backoffice/newAppointment/BookingSummary'
import { ChoiceSection } from '@/pages/backoffice/newAppointment/ChoiceSection'
import { PatientSection } from '@/pages/backoffice/newAppointment/PatientSection'
import { RadioChoice } from '@/pages/backoffice/newAppointment/RadioChoice'
import { TimeSection } from '@/pages/backoffice/newAppointment/TimeSection'

const missingTexts = {
  patient: 'Escolha um paciente ou crie um novo.',
  service: 'Escolha o serviço.',
  physiotherapist: 'Escolha o fisioterapeuta.',
  time: 'Escolha a hora.',
}

function useAppointmentChoices(firstLoaded) {
  const availability = useDeskAvailability(firstLoaded)
  const currentTime = useCurrentTime()
  const [searchParams] = useSearchParams()
  const { rows, lisbonDay, status } = availability
  const { services, physiotherapists } = rows
  const [serviceId, setServiceId] = useState(
    services.length === 1 ? services[0].id : undefined,
  )
  const [physiotherapistId, setPhysiotherapistId] = useState(() =>
    firstPhysiotherapistChoiceId(
      physiotherapists,
      searchParams.get(physiotherapistParameter),
    ),
  )
  const [pickedSlot, setPickedSlot] = useState()

  const physiotherapistChoices = deskPhysiotherapistChoices(physiotherapists)
  const service = services.find(({ id }) => id === serviceId)
  const physiotherapist = physiotherapistChoices.find(
    ({ id }) => id === physiotherapistId,
  )
  const times =
    status === 'ready' && service && physiotherapist
      ? findDeskTimes({
          service,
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
    availability,
    deskDays: deskWindow(currentTime),
    services,
    service,
    setServiceId,
    physiotherapistChoices,
    physiotherapist,
    setPhysiotherapistId,
    times,
    slot,
    lostSlot: times && !slot ? slotOfDay : undefined,
    setPickedSlot,
  }
}

function useSectionRefs() {
  return {
    patient: useRef(null),
    service: useRef(null),
    physiotherapist: useRef(null),
    time: useRef(null),
  }
}

function focusSection(section) {
  const control =
    section.querySelector('input[type=radio]') ?? section.querySelector('input')

  control?.focus()
}

function listMissing({ patientMode, choices }) {
  return Object.entries({
    patient: patientMode !== 'search',
    service: choices.service,
    physiotherapist: choices.physiotherapist,
    time: choices.slot,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name)
}

export function NewAppointmentForm({ firstLoaded }) {
  const choices = useAppointmentChoices(firstLoaded)
  const { availability, service, physiotherapist, slot } = choices
  const patientChoice = usePatientChoice()
  const search = usePatientSearch()
  const request = useDeskBookingRequest(availability.reload)
  const [wasPressed, setWasPressed] = useState(false)
  const sectionRefs = useSectionRefs()
  const confirmRef = useRef(null)
  const typedName = useWatch({
    control: patientChoice.newPatientForm.control,
    name: 'fullName',
  })
  const missing = listMissing({ patientMode: patientChoice.mode, choices })
  const errorOf = (name) =>
    wasPressed && missing.includes(name) ? missingTexts[name] : undefined

  function book(patient) {
    if (missing.length > 0) {
      focusSection(sectionRefs[missing[0]].current)
      return
    }

    request.send({
      serviceId: service.id,
      physiotherapistId: physiotherapist.id,
      appointmentStart: slot,
      patient,
    })
  }

  function confirm(event) {
    event.preventDefault()
    if (request.isSending) return

    setWasPressed(true)
    if (patientChoice.mode === 'new') {
      patientChoice.newPatientForm.handleSubmit((patient) => book(patient))()
      return
    }
    book({ id: patientChoice.patient?.id })
  }

  function dismissRefusalBefore(change) {
    return (value) => {
      request.dismissRefusal()
      change(value)
    }
  }

  function takeExistingPatient(patient) {
    patientChoice.replaceWith(patient)
    request.dismissRefusal()
    confirmRef.current.focus()
  }

  return (
    <form
      noValidate
      autoComplete="off"
      onSubmit={confirm}
      onChange={request.dismissRefusal}
      className="grid gap-x-12 gap-y-6 text-body-ui lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <PatientSection
          sectionRef={sectionRefs.patient}
          error={errorOf('patient')}
          patientChoice={{
            ...patientChoice,
            choose: dismissRefusalBefore(patientChoice.choose),
            searchAgain: dismissRefusalBefore(patientChoice.searchAgain),
          }}
          search={search}
        />
        <ChoiceSection
          sectionRef={sectionRefs.service}
          title="Serviço"
          error={errorOf('service')}
        >
          <div className="flex flex-col gap-2">
            {choices.services.map(({ id, name, duration_minutes: minutes }) => (
              <RadioChoice
                key={id}
                name="servico"
                value={id}
                checked={id === service?.id}
                onChange={() => choices.setServiceId(id)}
                className="justify-between gap-4 px-3"
              >
                <span>{name}</span>{' '}
                <span className="whitespace-nowrap">{minutes} min</span>
              </RadioChoice>
            ))}
          </div>
        </ChoiceSection>
        {choices.physiotherapistChoices.length > 1 && (
          <ChoiceSection
            sectionRef={sectionRefs.physiotherapist}
            title="Fisioterapeuta"
            error={errorOf('physiotherapist')}
          >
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
          sectionRef={sectionRefs.time}
          error={errorOf('time')}
          availability={{
            ...availability,
            chooseDay: dismissRefusalBefore(availability.chooseDay),
          }}
          deskDays={choices.deskDays}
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
          <BookingSummary
            patientName={
              patientChoice.mode === 'new'
                ? typedName.trim()
                : patientChoice.patient?.full_name
            }
            service={service}
            physiotherapist={physiotherapist}
            slot={slot}
            today={choices.deskDays.firstDay}
          />
          <BookingRefusal
            refusal={request.refusal}
            onUsePatient={takeExistingPatient}
          />
          <Button
            ref={confirmRef}
            type="submit"
            density="backoffice"
            loading={request.isSending}
            loadingLabel="A marcar"
            className="min-h-12 sm:self-start sm:px-8"
          >
            Marcar consulta
          </Button>
        </div>
      </div>
    </form>
  )
}
