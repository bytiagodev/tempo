import { useId } from 'react'
import { useSearchParams } from 'react-router'
import { useFocusOnStepChange } from '@/hooks/useFocusOnStepChange'
import { resolveBookingStep } from '@/lib/bookingSteps'
import { classNames } from '@/lib/classNames'
import { BookingLayout, splitClasses } from '@/pages/booking/BookingLayout'
import { ChoiceSummary } from '@/pages/booking/ChoiceSummary'
import { DayStep } from '@/pages/booking/DayStep'
import { DetailsStep } from '@/pages/booking/DetailsStep'
import { ServiceStep } from '@/pages/booking/ServiceStep'
import { StepHeading } from '@/pages/booking/StepHeading'
import { StepProgress } from '@/pages/booking/StepProgress'
import { TimeStep } from '@/pages/booking/TimeStep'
import { UnavailableNotice } from '@/pages/booking/UnavailableNotice'

const stepTitles = {
  1: 'Escolha o serviço',
  2: 'Escolha o dia',
  3: 'Escolha a hora',
  4: 'Dados da marcação',
}

export function BookingSteps({
  booking,
  detailsForm,
  bookingRequest,
  focusesOnLoad,
}) {
  const [searchParams] = useSearchParams()
  const { step, service, freeDays, day, slot, unavailableChoice } =
    resolveBookingStep({ searchParams, ...booking })
  const noticeId = useId()
  const hasNotice = Boolean(unavailableChoice) && freeDays.length > 0
  const headingRef = useFocusOnStepChange({
    shownView: unavailableChoice ? `${step}?${searchParams}` : step,
    focusesOnLoad: focusesOnLoad || Boolean(unavailableChoice),
  })

  const tracker = (
    <>
      <StepProgress step={step} />
      {service && <ChoiceSummary service={service} day={day} slot={slot} />}
    </>
  )

  return (
    <BookingLayout tracker={tracker}>
      <div className={classNames(splitClasses, 'gap-y-6')}>
        <div>
          <StepHeading
            ref={headingRef}
            step={step}
            title={stepTitles[step]}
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
          {step === 1 && <ServiceStep services={booking.services} />}
          {step === 2 && (
            <DayStep
              key={service.id}
              serviceId={service.id}
              freeDays={freeDays}
            />
          )}
          {step === 3 && <TimeStep serviceId={service.id} day={day} />}
          {step === 4 && (
            <DetailsStep
              form={detailsForm}
              request={bookingRequest}
              service={service}
              lisbonDay={day.lisbonDay}
              slot={slot}
            />
          )}
        </div>
      </div>
    </BookingLayout>
  )
}
