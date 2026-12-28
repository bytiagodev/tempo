import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/Button'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { Select } from '@/components/Select'
import { useWarnedSave } from '@/hooks/useWarnedSave'
import { panelHeadingClasses } from '@/lib/headingClasses'
import { dangerNoticeClasses } from '@/lib/noticeClasses'
import {
  absenceErrors,
  changeAbsenceDraft,
  hasTimes,
  newAbsenceDraft,
  reasonsFor,
  selectableDays,
  toAbsenceDetails,
  wholeClinic,
  wholeClinicName,
} from '@/lib/timeOff'
import { addTimeOffPath } from '@/lib/timeOffAction'
import {
  addTimeOffRefusalText,
  timeOffWarningTitle,
} from '@/lib/timeOffOutcome'
import { lisbonDayOf } from '@/lib/time'
import { AffectedWarning } from '@/pages/backoffice/AffectedWarning'
import { RadioChoice } from '@/pages/backoffice/newAppointment/RadioChoice'
import { TimeSelect } from '@/pages/backoffice/TimeSelect'

function Choices({ legend, name, choices, chosen, onChoose }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-small font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map(({ value, label }) => (
          <RadioChoice
            key={value}
            name={name}
            value={value}
            checked={chosen === value}
            onChange={() => onChoose(value)}
            className="px-4"
          >
            {label}
          </RadioChoice>
        ))}
      </div>
    </fieldset>
  )
}

function WhoChoices({ physiotherapists, chosen, onChoose }) {
  const choices = [
    ...physiotherapists.map(({ id, full_name: name }) => ({
      value: id,
      label: name,
    })),
    { value: wholeClinic, label: wholeClinicName },
  ]

  return (
    <Choices
      legend="Quem"
      name="who"
      choices={choices}
      chosen={chosen}
      onChoose={onChoose}
    />
  )
}

function DayFields({ draft, errors, now, onChange }) {
  const days = selectableDays(draft, now)

  return (
    <div className="grid items-start gap-4 sm:grid-cols-[12rem_12rem]">
      <Field label="Primeiro dia" error={errors.firstDay}>
        <Input
          type="date"
          name="firstDay"
          density="backoffice"
          value={draft.firstDay}
          onChange={(event) => onChange({ firstDay: event.target.value })}
          {...days.firstDay}
        />
      </Field>
      <Field label="Último dia" error={errors.lastDay}>
        <Input
          type="date"
          name="lastDay"
          density="backoffice"
          value={draft.lastDay}
          onChange={(event) => onChange({ lastDay: event.target.value })}
          {...days.lastDay}
        />
      </Field>
    </div>
  )
}

function HourFields({ draft, errors, onChange }) {
  if (draft.firstDay !== draft.lastDay) {
    return (
      <p className="text-ink-muted">Vários dias contam como dias inteiros.</p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <Choices
        legend="Horas"
        name="hours"
        choices={[
          { value: 'all-day', label: 'O dia todo' },
          { value: 'times', label: 'Entre duas horas' },
        ]}
        chosen={draft.isAllDay ? 'all-day' : 'times'}
        onChoose={(value) => onChange({ isAllDay: value === 'all-day' })}
      />
      {hasTimes(draft) && (
        <div className="flex flex-wrap items-start gap-4">
          <Field label="Das">
            <TimeSelect
              name="startTime"
              value={draft.startTime}
              onChange={(startTime) => onChange({ startTime })}
            />
          </Field>
          <Field label="Às" error={errors.endTime}>
            <TimeSelect
              name="endTime"
              value={draft.endTime}
              onChange={(endTime) => onChange({ endTime })}
            />
          </Field>
        </div>
      )}
    </div>
  )
}

export function AbsenceForm({ physiotherapists, now, onSaved, onCancel }) {
  const [timeOffId] = useState(() => crypto.randomUUID())
  const [draft, setDraft] = useState(() =>
    newAbsenceDraft(now, physiotherapists[0]?.id ?? wholeClinic),
  )
  const [showsErrors, setShowsErrors] = useState(false)
  const save = useWarnedSave(addTimeOffPath)
  const formRef = useRef(null)
  const headingRef = useRef(null)
  const noticeRef = useRef(null)
  const errors = showsErrors ? absenceErrors(draft, now) : {}
  const { result } = save

  useEffect(() => {
    headingRef.current.focus()
  }, [])

  useEffect(() => {
    if (result?.outcome === 'saved') onSaved()
    else if (result) noticeRef.current?.focus()
  }, [result, onSaved])

  function change(changes) {
    save.dismissResult()
    setDraft(changeAbsenceDraft(draft, changes))
  }

  function submit(event) {
    event.preventDefault()
    if (save.isSending) return

    const found = absenceErrors(draft, now)
    const firstInvalid = Object.keys(found).find((name) => found[name])

    if (!firstInvalid) {
      save.send(toAbsenceDetails(timeOffId, draft))
      return
    }

    setShowsErrors(true)
    formRef.current.elements[firstInvalid].focus()
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      aria-labelledby="new-absence-heading"
      className="flex flex-col gap-4 border border-border-strong p-4"
    >
      <h2
        id="new-absence-heading"
        ref={headingRef}
        tabIndex={-1}
        className={panelHeadingClasses.backoffice}
      >
        Nova ausência
      </h2>
      <fieldset
        disabled={save.isSending}
        className="flex min-w-0 flex-col gap-4"
      >
        <WhoChoices
          physiotherapists={physiotherapists}
          chosen={draft.who}
          onChoose={(who) => change({ who })}
        />
        <DayFields draft={draft} errors={errors} now={now} onChange={change} />
        <HourFields draft={draft} errors={errors} onChange={change} />
        <div className="sm:w-64">
          <Field label="Motivo">
            <Select
              name="reason"
              density="backoffice"
              value={draft.reason}
              onChange={(event) => change({ reason: event.target.value })}
            >
              {reasonsFor(draft.who).map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </fieldset>
      <div role="alert" className="empty:hidden">
        {result && result.outcome !== 'saved' && (
          <div ref={noticeRef} tabIndex={-1}>
            {result.outcome === 'affected' ? (
              <AffectedWarning
                title={timeOffWarningTitle(result)}
                appointments={result.appointments}
                today={lisbonDayOf(now)}
              />
            ) : (
              <p className={dangerNoticeClasses}>
                {addTimeOffRefusalText(result.outcome)}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="submit"
          density="backoffice"
          loading={save.isSending}
          loadingLabel="A guardar"
          className="min-h-12 sm:px-8"
        >
          {result?.outcome === 'affected' && result.appointments.length > 0
            ? 'Guardar mesmo assim'
            : 'Guardar ausência'}
        </Button>
        <Button
          variant="secondary"
          density="backoffice"
          disabled={save.isSending}
          onClick={onCancel}
          className="min-h-12"
        >
          Cancelar
        </Button>
      </div>
    </form>
  )
}
