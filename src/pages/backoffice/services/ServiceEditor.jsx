import { useEffect, useId, useRef } from 'react'
import { Button } from '@/components/Button'
import { Checkbox } from '@/components/Checkbox'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { Select } from '@/components/Select'
import { useServiceForm } from '@/hooks/useServiceForm'
import { dangerNoticeClasses } from '@/lib/noticeClasses'
import { durationChoices, turningOffWarning } from '@/lib/serviceForm'
import { offersCurrentValues, serviceRefusalText } from '@/lib/serviceOutcome'

function StateNote({ id, service, isActive, isLastBookable }) {
  const warns = service.active && !isActive && !isLastBookable

  return (
    <div id={id} role="status" className="empty:hidden">
      {isLastBookable && (
        <p className="text-ink-muted">
          É o único serviço que se pode marcar online, por isso não pode ser
          desativado.
        </p>
      )}
      {warns && (
        <p className="border border-warning bg-warning-tint p-3 font-bold">
          {turningOffWarning(service)}
        </p>
      )}
      {!service.active && !isActive && (
        <p className="text-ink-muted">
          Desativado: não aparece no site nem nas marcações.
        </p>
      )}
    </div>
  )
}

function SaveResult({ result, noticeRef, onShowCurrent }) {
  const isSaved = result?.outcome === 'saved'

  return (
    <>
      <div role="status" className="empty:hidden">
        {isSaved && (
          <p className="font-bold text-success">Alterações guardadas.</p>
        )}
      </div>
      <div role="alert" className="empty:hidden">
        {result && !isSaved && (
          <div ref={noticeRef} tabIndex={-1} className={dangerNoticeClasses}>
            <p>{serviceRefusalText(result.outcome)}</p>
            {offersCurrentValues(result.outcome) && (
              <Button
                variant="secondary"
                density="backoffice"
                className="mt-3"
                onClick={onShowCurrent}
              >
                Ver os valores atuais
              </Button>
            )}
          </div>
        )}
      </div>
    </>
  )
}

export function ServiceEditor({ service, isLastBookable }) {
  const headingId = useId()
  const noteId = useId()
  const priceRef = useRef(null)
  const noticeRef = useRef(null)
  const form = useServiceForm(service)
  const { draft, result } = form

  useEffect(() => {
    if (result && result.outcome !== 'saved') noticeRef.current?.focus()
  }, [result])

  function submit(event) {
    event.preventDefault()
    if (!form.save()) priceRef.current.focus()
  }

  function showCurrentValues() {
    form.showCurrentValues()
    priceRef.current.focus()
  }

  return (
    <li aria-labelledby={headingId} className="py-5">
      <h2 id={headingId} className="text-heading-3">
        {service.name}
      </h2>
      {service.description && (
        <p className="max-w-reading text-ink-muted">{service.description}</p>
      )}
      <form
        noValidate
        onSubmit={submit}
        aria-labelledby={headingId}
        className="mt-3 flex flex-col gap-3"
      >
        <fieldset
          disabled={form.isSending}
          className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5"
        >
          <div className="sm:w-52">
            <Field label="Preço (€)" error={form.priceError}>
              <Input
                ref={priceRef}
                density="backoffice"
                inputMode="decimal"
                autoComplete="off"
                value={draft.price}
                onChange={(event) => form.change({ price: event.target.value })}
                className="w-full tabular-nums"
              />
            </Field>
          </div>
          <div className="sm:w-52">
            <Field
              label={
                service.session_count > 1 ? 'Duração de cada sessão' : 'Duração'
              }
            >
              <Select
                density="backoffice"
                value={draft.durationMinutes}
                onChange={(event) =>
                  form.change({ durationMinutes: Number(event.target.value) })
                }
                className="w-full tabular-nums"
              >
                {durationChoices.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} min
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Checkbox
            label="Ativo"
            checked={draft.isActive}
            disabled={isLastBookable && draft.isActive}
            aria-describedby={noteId}
            onChange={(event) =>
              form.change({ isActive: event.target.checked })
            }
            className="sm:mt-5"
          />
        </fieldset>
        <StateNote
          id={noteId}
          service={service}
          isActive={draft.isActive}
          isLastBookable={isLastBookable}
        />
        <SaveResult
          result={result}
          noticeRef={noticeRef}
          onShowCurrent={showCurrentValues}
        />
        <Button
          type="submit"
          density="backoffice"
          loading={form.isSending}
          loadingLabel="A guardar"
          aria-describedby={headingId}
          className="min-h-12 sm:self-start sm:px-8"
        >
          Guardar
        </Button>
      </form>
    </li>
  )
}
