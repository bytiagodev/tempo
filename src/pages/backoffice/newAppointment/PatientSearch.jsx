import { Button } from '@/components/Button'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { formatMobilePhone } from '@/lib/contactLinks'

const mostPatientsShown = 8

function searchStatus({ isWaiting, patients }) {
  if (isWaiting) return 'A procurar'
  if (!patients) return ''
  if (patients.length === 0) return 'Nenhum paciente encontrado.'
  if (patients.length === mostPatientsShown) {
    return 'Aparecem 8 pacientes, no máximo. Escreva mais para acertar.'
  }

  return patients.length === 1
    ? '1 paciente encontrado.'
    : `${patients.length} pacientes encontrados.`
}

function SearchFailure({ search }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="font-bold text-danger">Não foi possível procurar.</p>
      <Button
        variant="secondary"
        density="backoffice"
        loading={search.isRetrying}
        loadingLabel="A procurar"
        onClick={search.retry}
      >
        Tentar de novo
      </Button>
    </div>
  )
}

function FoundPatient({ patient, onChoose }) {
  return (
    <li>
      <button
        type="button"
        onClick={onChoose}
        className="flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-between gap-x-4 px-3 py-1 text-left hover:field-accent focus-visible:-outline-offset-3"
      >
        <span className="min-w-0 font-bold wrap-anywhere">
          {patient.full_name}
        </span>
        <span className="tabular-nums">{formatMobilePhone(patient.phone)}</span>
      </button>
    </li>
  )
}

export function PatientSearch({ search, onChoose, onCreate }) {
  const { text, changeText, patients, hasFailed } = search

  function chooseOnlyMatch(event) {
    if (event.key !== 'Enter') return

    event.preventDefault()
    if (patients?.length === 1) onChoose(patients[0])
  }

  return (
    <>
      <Field
        label="Procurar por nome ou telemóvel"
        hint="Escreva pelo menos 3 letras ou algarismos."
      >
        <Input
          type="search"
          density="backoffice"
          autoFocus
          autoComplete="off"
          spellCheck={false}
          value={text}
          onChange={(event) => changeText(event.target.value)}
          onKeyDown={chooseOnlyMatch}
        />
      </Field>
      {hasFailed && <SearchFailure search={search} />}
      <p role="status" className="text-small empty:hidden">
        {searchStatus(search)}
      </p>
      {patients?.length > 0 && (
        <ul
          aria-label="Pacientes encontrados"
          className="divide-y divide-border border-y border-border"
        >
          {patients.map((patient) => (
            <FoundPatient
              key={patient.id}
              patient={patient}
              onChoose={() => onChoose(patient)}
            />
          ))}
        </ul>
      )}
      <Button
        variant="secondary"
        density="backoffice"
        className="self-start"
        onClick={onCreate}
      >
        Criar paciente
      </Button>
    </>
  )
}
