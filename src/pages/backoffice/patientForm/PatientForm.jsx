import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/Button'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { Textarea } from '@/components/Textarea'
import { usePatientSave } from '@/hooks/usePatientSave'
import { mergeAfterChange, toFieldTexts } from '@/lib/patientForm'
import { patientFormSchema } from '@/lib/validation'
import { FieldChange } from '@/pages/backoffice/patientForm/FieldChange'
import { SaveRefusal } from '@/pages/backoffice/patientForm/SaveRefusal'

const fields = [
  {
    name: 'fullName',
    label: 'Nome',
    Control: Input,
    attributes: { type: 'text', autoCapitalize: 'words', spellCheck: false },
  },
  {
    name: 'phone',
    label: 'Telemóvel',
    Control: Input,
    attributes: { type: 'tel' },
  },
  {
    name: 'email',
    label: 'Email (opcional)',
    Control: Input,
    attributes: { type: 'email', autoCapitalize: 'none', spellCheck: false },
  },
  {
    name: 'nif',
    label: 'NIF (opcional)',
    Control: Input,
    attributes: { type: 'text', inputMode: 'numeric' },
  },
  {
    name: 'internalNote',
    label: 'Nota interna (opcional)',
    hint: 'Só notas práticas, como horários. Nada sobre saúde.',
    Control: Textarea,
    attributes: { rows: 3 },
  },
]

function PatientField({ field, form, change, onUseCurrent }) {
  const { name, label, hint, Control, attributes } = field
  const changeId = useId()

  return (
    <div className="flex flex-col gap-1">
      <Field
        label={label}
        hint={hint}
        error={form.formState.errors[name]?.message}
      >
        <Control
          {...attributes}
          density={Control === Input ? 'backoffice' : undefined}
          autoComplete="off"
          aria-describedby={change ? changeId : undefined}
          {...form.register(name)}
        />
      </Field>
      {change && (
        <FieldChange
          id={changeId}
          label={label}
          change={change}
          onUseCurrent={onUseCurrent}
        />
      )}
    </div>
  )
}

export function PatientForm({ patientId, openedDetails, submitLabel }) {
  const form = useForm({
    resolver: zodResolver(patientFormSchema),
    defaultValues: toFieldTexts(openedDetails),
  })
  const [changes, setChanges] = useState({})
  const noticeRef = useRef(null)

  function showWhatChanged({ base, current }) {
    const merged = mergeAfterChange({ base, current, typed: form.getValues() })

    for (const [name, text] of Object.entries(merged.texts)) {
      form.setValue(name, text)
    }
    form.clearErrors()
    setChanges(merged.changes)
  }

  const save = usePatientSave({
    patientId,
    openedDetails,
    onChangedMeanwhile: showWhatChanged,
  })
  const { refusal } = save

  useEffect(() => {
    if (refusal) noticeRef.current?.focus()
  }, [refusal])

  function takeCurrentValue(name) {
    form.setValue(name, changes[name].current)
    form.clearErrors(name)
    setChanges((shown) => ({ ...shown, [name]: undefined }))
    form.setFocus(name)
  }

  function submit(event) {
    event.preventDefault()
    if (save.isSending) return

    form.handleSubmit(save.send)()
  }

  function dismissRefusal() {
    if (refusal && refusal.outcome !== 'patient_changed') save.dismissRefusal()
  }

  return (
    <form
      noValidate
      autoComplete="off"
      onSubmit={submit}
      onChange={dismissRefusal}
      className="flex max-w-reading flex-col gap-5 text-body-ui"
    >
      {fields.map((field) => (
        <PatientField
          key={field.name}
          field={field}
          form={form}
          change={changes[field.name]}
          onUseCurrent={() => takeCurrentValue(field.name)}
        />
      ))}
      <SaveRefusal refusal={refusal} noticeRef={noticeRef} />
      <Button
        type="submit"
        density="backoffice"
        loading={save.isSending}
        loadingLabel="A guardar"
        className="min-h-12 sm:self-start sm:px-8"
      >
        {save.wasChanged ? 'Guardar mesmo assim' : submitLabel}
      </Button>
    </form>
  )
}
