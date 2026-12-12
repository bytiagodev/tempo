import { useSearchParams } from 'react-router'
import { useFocusOnStepChange } from '@/hooks/useFocusOnStepChange'
import { resolveBookingStep } from '@/lib/bookingSteps'
import { ChoiceSummary } from '@/pages/booking/ChoiceSummary'
import { DayStep } from '@/pages/booking/DayStep'
import { ServiceStep } from '@/pages/booking/ServiceStep'
import { StepHeading } from '@/pages/booking/StepHeading'

const stepTitles = {
  1: 'Escolha o serviço',
  2: 'Escolha o dia',
  3: 'Escolha a hora',
  4: 'Os seus dados',
}

export function BookingSteps({ booking }) {
  const [searchParams] = useSearchParams()
  const { step, service, freeDays, day, slot } = resolveBookingStep({
    searchParams,
    ...booking,
  })
  const headingRef = useFocusOnStepChange(step)

  return (
    <>
      {service && <ChoiceSummary service={service} day={day} slot={slot} />}
      <StepHeading ref={headingRef} step={step} title={stepTitles[step]} />
      {step === 1 && <ServiceStep services={booking.services} />}
      {step === 2 && (
        <DayStep key={service.id} serviceId={service.id} freeDays={freeDays} />
      )}
      {step > 2 && <p>Este passo ainda está em construção.</p>}
    </>
  )
}
