import { isSearchable } from '@/lib/deskBooking'
import {
  formatLisbonTime,
  formatUpcomingLisbonDay,
  lisbonDayOf,
} from '@/lib/time'

export const patientListPagePath = '/gestao/pacientes'
export const patientListRequestPath = '/gestao/consulta/lista-pacientes'

const filterParameter = 'filtro'
const sortParameter = 'ordem'
const pageParameter = 'pagina'

export const patientFilters = [
  { value: 'all', label: 'Todos' },
  {
    value: 'with_next',
    addressValue: 'com-consulta',
    label: 'Com consulta marcada',
  },
  {
    value: 'without_next',
    addressValue: 'sem-consulta',
    label: 'Sem consulta marcada',
  },
]

export const patientSorts = [
  { value: 'name', label: 'Nome' },
  {
    value: 'next_appointment',
    addressValue: 'proxima-consulta',
    label: 'Próxima consulta',
  },
]

function readChoice(choices, addressValue) {
  const chosen = choices.find(
    (choice) => choice.addressValue === addressValue && addressValue,
  )

  return (chosen ?? choices[0]).value
}

function addressValueOf(choices, value) {
  return choices.find((choice) => choice.value === value)?.addressValue
}

function readPage(text) {
  return /^[1-9]\d{0,5}$/.test(text ?? '') ? Number(text) : 1
}

export function readPatientListAddress(searchParams) {
  return {
    filter: readChoice(patientFilters, searchParams.get(filterParameter)),
    sort: readChoice(patientSorts, searchParams.get(sortParameter)),
    page: readPage(searchParams.get(pageParameter)),
  }
}

export function patientListAddress({
  filter = 'all',
  sort = 'name',
  page = 1,
}) {
  const searchParams = new URLSearchParams()
  const filterValue = addressValueOf(patientFilters, filter)
  const sortValue = addressValueOf(patientSorts, sort)

  if (filterValue) searchParams.set(filterParameter, filterValue)
  if (sortValue) searchParams.set(sortParameter, sortValue)
  if (page > 1) searchParams.set(pageParameter, String(page))

  const query = searchParams.toString()
  return query ? `${patientListPagePath}?${query}` : patientListPagePath
}

export function patientRecordPath(patientId) {
  return `${patientListPagePath}/${patientId}`
}

export const newPatientPath = `${patientListPagePath}/novo`

export function patientEditPath(patientId) {
  return `${patientRecordPath(patientId)}/editar`
}

export function toSearchText(typedText) {
  return isSearchable(typedText) ? typedText.trim() : ''
}

export function answersRequest(answer, request) {
  const asked = answer?.request

  return (
    asked !== undefined &&
    asked.searchText === request.searchText &&
    asked.filter === request.filter &&
    asked.sort === request.sort &&
    (asked.page === request.page || answer.page === request.page)
  )
}

export function nextAppointmentText(appointmentStart, now) {
  if (!appointmentStart) return 'Sem consulta marcada'

  const day = formatUpcomingLisbonDay(lisbonDayOf(appointmentStart), now)

  return `${day}, ${formatLisbonTime(appointmentStart)}`
}

export function patientCountText(total) {
  return total === 1 ? '1 paciente' : `${total} pacientes`
}

export function noPatientsText({ searchText, filter }) {
  if (searchText) return 'Nenhum paciente encontrado.'
  if (filter === 'with_next') return 'Nenhum paciente com consulta marcada.'
  if (filter === 'without_next') return 'Nenhum paciente sem consulta marcada.'

  return 'Ainda não há pacientes.'
}

export function pageCountOf({ total, pageSize }) {
  return Math.max(Math.ceil(total / pageSize), 1)
}
