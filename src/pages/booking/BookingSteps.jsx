import { useId } from 'react'
import { useSearchParams } from 'react-router'
import { useFocusOnStepChange } from '@/hooks/useFocusOnStepChange'
import { resolveBookingStep } from '@/lib/bookingSteps'
import { classNames } from '@/lib/classNames'
import { BookingLayout, splitClasses } from '@/pages/booking/BookingLayout'
import { ChoiceSummary } from '@/pages/booking/ChoiceSummary'
import { DayStep } from '@/pages/booking/DayStep'
import { DetailsStep } from '@/pages/booking/DetailsStep'
import { PhysiotherapistStep } from '@/pages/booking/PhysiotherapistStep'
import { ServiceStep } from '@/pages/booking/ServiceStep'
import { StepHeading } from '@/pages/booking/StepHeading'
import { StepProgress } from '@/pages/booking/StepProgress'
import { TimeStep } from '@/pages/booking/TimeStep'
import { UnavailableNotice } from '@/pages/booking/UnavailableNotice'

const stepTitles = {
  service: 'Escolha o serviço',
  physiotherapist: 'Com quem quer marcar?',
  day: 'Escolha o dia',
  time: 'Escolha a hora',
  details: 'Dados da marcação',
}

export function BookingSteps({
  booking,
  detailsForm,
  bookingRequest,
  focusesOnLoad,
}) {
  const [searchParams] = useSearchParams()
  const {
    stepName,
    step,
    stepCount,
    service,
    physiotherapist,
    chosenPhysiotherapist,
    requestedDay,
    requestedTime,
    freeDays,
    day,
    slot,
    unavailableChoice,
  } = resolveBookingStep({ searchParams, ...booking })
  const noticeId = useId()
  const hasNotice = Boolean(unavailableChoice) && freeDays?.length !== 0
  const headingRef = useFocusOnStepChange({
    shownView: unavailableChoice ? `${stepName}?${searchParams}` : stepName,
    focusesOnLoad: focusesOnLoad || Boolean(unavailableChoice),
  })

  const tracker = (
    <>
      <StepProgress step={step} stepCount={stepCount} />
      {service && (
        <ChoiceSummary
          service={service}
          physiotherapist={chosenPhysiotherapist}
          day={day}
          slot={slot}
        />
      )}
    </>
  )

  return (
    <BookingLayout tracker={tracker}>
      <div className={classNames(splitClasses, 'gap-y-6')}>
        <div>
          <StepHeading
            ref={headingRef}
            step={step}
            stepCount={stepCount}
            title={stepTitles[stepName]}
            noticeId={hasNotice ? noticeId : undefined}
          />
          {hasNotice && (
            <UnavailableNotice
              id={noticeId}
              unavailableChoice={unavailableChoice}
            />
          )}
        </div>
        <div>
          {stepName === 'service' && (
            <ServiceStep services={booking.services} />
          )}
          {stepName === 'physiotherapist' && (
            <PhysiotherapistStep
              serviceId={service.id}
              physiotherapists={booking.physiotherapists}
              requestedDay={requestedDay}
              requestedTime={requestedTime}
            />
          )}
          {stepName === 'day' && (
            <DayStep
              key={`${service.id} ${physiotherapist.id}`}
              serviceId={service.id}
              physiotherapistId={chosenPhysiotherapist?.id}
              freeDays={freeDays}
            />
          )}
          {stepName === 'time' && (
            <TimeStep
              serviceId={service.id}
              physiotherapistId={chosenPhysiotherapist?.id}
              day={day}
            />
          )}
          {stepName === 'details' && (
            <DetailsStep
              form={detailsForm}
              request={bookingRequest}
              service={service}
              physiotherapist={physiotherapist}
              chosenPhysiotherapist={chosenPhysiotherapist}
              lisbonDay={day.lisbonDay}
              slot={slot}
            />
          )}
        </div>
      </div>
    </BookingLayout>
  )
}
