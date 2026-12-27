import { useRef } from 'react'
import { useLoaderData } from 'react-router'
import { Button } from '@/components/Button'
import { ButtonLink } from '@/components/ButtonLink'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { Link } from '@/components/Link'
import { PageMetadata } from '@/components/PageMetadata'
import { usePatientList } from '@/hooks/usePatientList'
import {
  newPatientPath,
  noPatientsText,
  pageCountOf,
  patientCountText,
  patientFilters,
  patientListAddress,
  patientSorts,
} from '@/lib/patientList'
import { buildPageTitle } from '@/lib/pageTitle'
import { openedFromListState } from '@/lib/patientRecord'
import { ResponsiveLabel } from '@/pages/backoffice/agenda/ResponsiveLabel'
import { PageHeading } from '@/pages/backoffice/PageHeading'
import { ListChoices } from '@/pages/backoffice/patientList/ListChoices'
import { ListSelect } from '@/pages/backoffice/patientList/ListSelect'
import { PageLinks } from '@/pages/backoffice/patientList/PageLinks'
import { PatientRows } from '@/pages/backoffice/patientList/PatientRows'

function SearchForm({ list }) {
  function searchNow(event) {
    event.preventDefault()
    list.searchNow()
  }

  return (
    <form role="search" onSubmit={searchNow} className="max-w-reading">
      <Field
        label="Procurar por nome ou telemóvel"
        hint="Escreva pelo menos 3 letras ou algarismos."
      >
        <Input
          type="search"
          density="backoffice"
          autoComplete="off"
          spellCheck={false}
          value={list.typedText}
          onChange={(event) => list.changeText(event.target.value)}
        />
      </Field>
    </form>
  )
}

function ListFailure({ list }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p className="font-bold text-danger">
        Não foi possível carregar os pacientes.
      </p>
      <Button
        variant="secondary"
        density="backoffice"
        loading={list.isRetrying}
        loadingLabel="A carregar"
        onClick={list.retry}
      >
        Tentar de novo
      </Button>
    </div>
  )
}

function NobodyListed({ asked }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <p>{noPatientsText(asked)}</p>
      {asked.searchText && asked.filter !== 'all' && (
        <Link
          to={patientListAddress({ sort: asked.sort })}
          preventScrollReset
          className="inline-flex min-h-10 items-center"
        >
          Procurar em todos os pacientes
        </Link>
      )}
    </div>
  )
}

function statusText({ isCurrent, request, answer }) {
  if (!isCurrent) return request.searchText ? 'A procurar' : 'A carregar'
  if (answer.outcome !== 'patients_listed' || answer.total === 0) return ''

  return patientCountText(answer.total)
}

function ListResults({ list }) {
  const statusRef = useRef(null)
  const { answer, isCurrent, address } = list
  const isListed = answer?.outcome === 'patients_listed'
  const pageCount = isListed ? pageCountOf(answer) : 1

  return (
    <div aria-busy={!isCurrent} className="flex flex-col gap-2">
      <p
        ref={statusRef}
        role="status"
        tabIndex={-1}
        className="text-small tabular-nums empty:hidden"
      >
        {statusText(list)}
      </p>
      {isCurrent && !isListed && <ListFailure list={list} />}
      {isListed && answer.patients.length > 0 && (
        <PatientRows patients={answer.patients} />
      )}
      {isListed && isCurrent && answer.total === 0 && (
        <NobodyListed asked={answer.request} />
      )}
      {isListed && pageCount > 1 && (
        <PageLinks
          address={{ ...address, page: answer.page }}
          pageCount={pageCount}
          onFollow={() => statusRef.current.focus()}
        />
      )}
    </div>
  )
}

export function PatientListPage() {
  const { memory } = useLoaderData()
  const list = usePatientList(memory)
  const { filter, sort } = list.address
  const choiceGroups = [
    {
      label: 'Mostrar',
      choices: patientFilters,
      chosenValue: filter,
      addressOf: (value) => patientListAddress({ filter: value, sort }),
    },
    {
      label: 'Ordenar por',
      choices: patientSorts,
      chosenValue: sort,
      addressOf: (value) => patientListAddress({ filter, sort: value }),
    },
  ]

  return (
    <div className="flex max-w-4xl flex-col gap-2.5 max-md:-mt-2 md:gap-4">
      <PageMetadata title={buildPageTitle('Pacientes')} />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <PageHeading className="">Pacientes</PageHeading>
        <ButtonLink
          to={newPatientPath}
          state={openedFromListState}
          density="backoffice"
          aria-label="Novo paciente"
        >
          <ResponsiveLabel full="Novo paciente" short="Novo" fullFrom="md" />
        </ButtonLink>
      </div>
      <SearchForm list={list} />
      <div className="border-b border-border pb-2 md:pb-4">
        <div className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-2 min-[360px]:grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)] md:hidden">
          {choiceGroups.map((group) => (
            <ListSelect key={group.label} {...group} />
          ))}
        </div>
        <div className="flex flex-col gap-3 max-md:hidden lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          {choiceGroups.map((group) => (
            <ListChoices key={group.label} {...group} />
          ))}
        </div>
      </div>
      <ListResults list={list} />
    </div>
  )
}
