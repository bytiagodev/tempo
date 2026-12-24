import { Button } from '@/components/Button'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { formatMobilePhone } from '@/lib/contactLinks'
import { ChoiceSection } from '@/pages/backoffice/newAppointment/ChoiceSection'
import { PatientSearch } from '@/pages/backoffice/newAppointment/PatientSearch'

function ChosenPatient({ patient, takesFocus, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 border-y border-border py-2">
      <p className="min-w-0">
        <span className="block font-bold wrap-anywhere">
          {patient.full_name}
        </span>
        <span className="block tabular-nums">
          {formatMobilePhone(patient.phone)}
        </span>
      </p>
      <Button
        variant="secondary"
        density="backoffice"
        autoFocus={takesFocus}
        onClick={onChange}
      >
        Mudar
      </Button>
    </div>
  )
}

function NewPatientFields({ form, onSearch }) {
  const { register, formState } = form
  const { errors } = formState

  return (
    <>
      <Field label="Nome" error={errors.fullName?.message}>
        <Input
          type="text"
          density="backoffice"
          autoFocus
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          {...register('fullName')}
        />
      </Field>
      <Field label="Telemóvel" error={errors.phone?.message}>
        <Input
          type="tel"
          density="backoffice"
          autoComplete="off"
          {...register('phone')}
        />
      </Field>
      <Field label="Email (opcional)" error={errors.email?.message}>
        <Input
          type="email"
          density="backoffice"
          autoComplete="off"
          {...register('email')}
        />
      </Field>
      <Button
        variant="secondary"
        density="backoffice"
        className="self-start"
        onClick={onSearch}
      >
        Procurar paciente
      </Button>
    </>
  )
}

export function PatientSection({ sectionRef, error, patientChoice, search }) {
  const { mode, patient, takesFocus, newPatientForm } = patientChoice

  return (
    <ChoiceSection sectionRef={sectionRef} title="Paciente" error={error}>
      {mode === 'chosen' && (
        <ChosenPatient
          patient={patient}
          takesFocus={takesFocus}
          onChange={patientChoice.searchAgain}
        />
      )}
      {mode === 'new' && (
        <NewPatientFields
          form={newPatientForm}
          onSearch={patientChoice.searchAgain}
        />
      )}
      {mode === 'search' && (
        <PatientSearch
          search={search}
          onChoose={patientChoice.choose}
          onCreate={() => patientChoice.create(search.text)}
        />
      )}
    </ChoiceSection>
  )
}
