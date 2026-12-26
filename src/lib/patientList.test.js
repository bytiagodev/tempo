import { describe, expect, it } from 'vitest'
import {
  answersRequest,
  nextAppointmentText,
  noPatientsText,
  pageCountOf,
  patientCountText,
  patientListAddress,
  patientRecordPath,
  readPatientListAddress,
  toSearchText,
} from '@/lib/patientList'

function read(query) {
  return readPatientListAddress(new URLSearchParams(query))
}

describe('the address of the patient list', () => {
  it('is everyone, by name, on the first page when nothing is said', () => {
    expect(read('')).toEqual({ filter: 'all', sort: 'name', page: 1 })
  })

  it('carries the filter, the order and the page', () => {
    expect(read('filtro=com-consulta&ordem=proxima-consulta&pagina=3')).toEqual(
      { filter: 'with_next', sort: 'next_appointment', page: 3 },
    )
    expect(read('filtro=sem-consulta').filter).toBe('without_next')
  })

  it.each([
    'filtro=tudo',
    'filtro=',
    'ordem=data',
    'pagina=0',
    'pagina=-2',
    'pagina=2.5',
    'pagina=dois',
    'pagina=1e3',
    'pagina=99999999',
  ])('falls back quietly for %s', (query) => {
    expect(read(query)).toEqual({ filter: 'all', sort: 'name', page: 1 })
  })

  it('leaves the defaults out', () => {
    expect(patientListAddress({})).toBe('/gestao/pacientes')
    expect(patientListAddress({ filter: 'all', sort: 'name', page: 1 })).toBe(
      '/gestao/pacientes',
    )
  })

  it('writes what differs from them', () => {
    expect(
      patientListAddress({
        filter: 'without_next',
        sort: 'next_appointment',
        page: 2,
      }),
    ).toBe(
      '/gestao/pacientes?filtro=sem-consulta&ordem=proxima-consulta&pagina=2',
    )
  })

  it('points a patient at their record', () => {
    expect(patientRecordPath('abc')).toBe('/gestao/pacientes/abc')
  })
})

describe('what is searched', () => {
  it.each([
    ['', ''],
    ['an', ''],
    ['a  n', ''],
    ['  ana ', 'ana'],
    ['912 345', '912 345'],
  ])('reads %j as %j', (typed, searched) => {
    expect(toSearchText(typed)).toBe(searched)
  })
})

describe('whether an answer is for what is asked', () => {
  const request = { searchText: '', filter: 'all', sort: 'name', page: 2 }

  it('is when everything matches', () => {
    expect(answersRequest({ request, page: 2 }, request)).toBe(true)
  })

  it.each([
    ['searchText', 'ana'],
    ['filter', 'with_next'],
    ['sort', 'next_appointment'],
    ['page', 1],
  ])('is not when the %s differs', (key, value) => {
    const answer = { request, page: 2 }

    expect(answersRequest(answer, { ...request, [key]: value })).toBe(false)
  })

  it('is for the last page that was given instead of one past the end', () => {
    const answer = { request: { ...request, page: 9 }, page: 3 }

    expect(answersRequest(answer, { ...request, page: 3 })).toBe(true)
  })

  it('is not when there is no answer', () => {
    expect(answersRequest(undefined, request)).toBe(false)
  })
})

describe('the next appointment', () => {
  const now = new Date('2026-12-26T10:00:00Z')

  it.each([
    [null, 'Sem consulta marcada'],
    ['2026-12-26T15:00:00Z', 'hoje, 15:00'],
    ['2026-12-27T09:30:00Z', 'amanhã, 09:30'],
    ['2026-12-29T10:00:00Z', 'terça, 10:00'],
    ['2027-04-05T09:00:00Z', '5 de abril, 10:00'],
  ])('writes %s as %s', (appointmentStart, text) => {
    expect(nextAppointmentText(appointmentStart, now)).toBe(text)
  })
})

describe('the texts of the list', () => {
  it('counts patients', () => {
    expect(patientCountText(0)).toBe('0 pacientes')
    expect(patientCountText(1)).toBe('1 paciente')
    expect(patientCountText(60)).toBe('60 pacientes')
  })

  it.each([
    [{ searchText: 'ana', filter: 'all' }, 'Nenhum paciente encontrado.'],
    [
      { searchText: '', filter: 'with_next' },
      'Nenhum paciente com consulta marcada.',
    ],
    [
      { searchText: '', filter: 'without_next' },
      'Nenhum paciente sem consulta marcada.',
    ],
    [{ searchText: '', filter: 'all' }, 'Ainda não há pacientes.'],
  ])('says why nobody shows for %j', (request, text) => {
    expect(noPatientsText(request)).toBe(text)
  })

  it.each([
    [0, 1],
    [25, 1],
    [26, 2],
    [60, 3],
  ])('gives %i patients %i pages', (total, pages) => {
    expect(pageCountOf({ total, pageSize: 25 })).toBe(pages)
  })
})
