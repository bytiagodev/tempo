import { Button } from '@/components/Button'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { bookingPath } from '@/lib/bookingSteps'
import { formatLisbonTime } from '@/lib/time'
import { BookingFailure } from '@/pages/booking/BookingFailure'
import { HoneypotField } from '@/pages/booking/HoneypotField'

export function DetailsStep({
  form,
  request,
  service,
  physiotherapist,
  chosenPhysiotherapist,
  lisbonDay,
  slot,
}) {
  const { register, handleSubmit, formState } = form
  const { errors } = formState
  const { send, result, isSending } = request
  const isAboutThisChoice =
    result?.appointmentStart === slot &&
    result.service.id === service.id &&
    result.physiotherapistId === physiotherapist.id
  const physiotherapistStepPath =
    chosenPhysiotherapist &&
    bookingPath({
      serviceId: service.id,
      lisbonDay,
      time: formatLisbonTime(slot),
    })
  const failure = !isSending && isAboutThisChoice ? result.outcome : undefined

  function book(details) {
    return send({
      ...details,
      service,
      physiotherapistId: physiotherapist.id,
      appointmentStart: slot,
    })
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(book)}
      className="relative max-w-xl"
    >
      <p className="mb-6 bg-background-alt p-4">
        Esta clínica é fictícia e a marcação não é real. Use um nome e um
        telemóvel inventados.
      </p>
      <div className="mb-6 flex flex-col gap-4">
        <Field
          label="Nome de quem vem à consulta"
          error={errors.fullName?.message}
        >
          <Input
            type="text"
            autoComplete="off"
            autoCapitalize="words"
            spellCheck={false}
            {...register('fullName')}
          />
        </Field>
        <Field label="Telemóvel de contacto" error={errors.phone?.message}>
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            {...register('phone')}
          />
        </Field>
      </div>
      <HoneypotField {...register('honeypot')} />
      <BookingFailure
        outcome={failure}
        physiotherapistStepPath={physiotherapistStepPath}
        timeStepPath={bookingPath({
          serviceId: service.id,
          physiotherapistId: chosenPhysiotherapist?.id,
          lisbonDay,
        })}
      />
      <Button
        type="submit"
        loading={isSending}
        className="min-h-14 w-full text-lead sm:w-auto sm:px-10"
      >
        Marcar consulta
      </Button>
    </form>
  )
}
