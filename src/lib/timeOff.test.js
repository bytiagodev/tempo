import { describe, expect, it } from 'vitest'
import {
  absenceErrors,
  absencePeriodText,
  changeAbsenceDraft,
  hasTimes,
  newAbsenceDraft,
  reasonsFor,
  selectableDays,
  toAbsenceDetails,
  toAbsenceList,
  wholeClinic,
} from '@/lib/timeOff'

const now = new Date('2030-05-06T10:00:00Z')
const today = '2030-05-06'
const draft = newAbsenceDraft(now, 'joana')
const errorsOf = (change) => absenceErrors({ ...draft, ...change }, now)
const noErrors = {
  firstDay: undefined,
  lastDay: undefined,
  endTime: undefined,
}

describe('the reasons', () => {
  it('are one list for a person and another for the clinic', () => {
    expect(reasonsFor('joana')).toEqual(['Férias', 'Formação', 'Outro'])
    expect(reasonsFor(wholeClinic)).toEqual([
      'Feriado',
      'Férias da clínica',
      'Outro',
    ])
  })
})

describe('newAbsenceDraft', () => {
  it('starts today, all day, with the first reason', () => {
    expect(draft).toMatchObject({
      who: 'joana',
      firstDay: today,
      lastDay: today,
      isAllDay: true,
      reason: 'Férias',
    })
  })
})

describe('changeAbsenceDraft', () => {
  it('takes the last day along with a first day of one day', () => {
    expect(changeAbsenceDraft(draft, { firstDay: '2030-05-10' }).lastDay).toBe(
      '2030-05-10',
    )
  })

  it('keeps a later last day, and moves one that would end up before', () => {
    const several = { ...draft, lastDay: '2030-05-10' }

    expect(
      changeAbsenceDraft(several, { firstDay: '2030-05-08' }).lastDay,
    ).toBe('2030-05-10')
    expect(
      changeAbsenceDraft(several, { firstDay: '2030-05-12' }).lastDay,
    ).toBe('2030-05-12')
  })

  it('changes the reason when the list changes and keeps one both have', () => {
    expect(changeAbsenceDraft(draft, { who: wholeClinic }).reason).toBe(
      'Feriado',
    )
    expect(
      changeAbsenceDraft({ ...draft, reason: 'Outro' }, { who: wholeClinic })
        .reason,
    ).toBe('Outro')
  })
})

describe('hasTimes', () => {
  it('holds only between two times of a single day', () => {
    expect(hasTimes(draft)).toBe(false)
    expect(hasTimes({ ...draft, isAllDay: false })).toBe(true)
    expect(hasTimes({ ...draft, isAllDay: false, lastDay: '2030-05-07' })).toBe(
      false,
    )
  })
})

describe('selectableDays', () => {
  it('limits how far ahead and how long', () => {
    expect(selectableDays(draft, now)).toEqual({
      firstDay: { min: today, max: '2031-05-06' },
      lastDay: { min: today, max: '2030-11-01' },
    })
  })
})

describe('absenceErrors', () => {
  it('accepts today, all day', () => {
    expect(errorsOf({})).toEqual(noErrors)
  })

  it('asks for the days', () => {
    expect(errorsOf({ firstDay: '', lastDay: '' })).toMatchObject({
      firstDay: 'Escolha o dia.',
      lastDay: 'Escolha o dia.',
    })
  })

  it('refuses a first day before today or more than 365 days ahead', () => {
    expect(errorsOf({ firstDay: '2030-05-05' }).firstDay).toBe(
      'O primeiro dia não pode ser anterior a hoje.',
    )
    expect(errorsOf({ firstDay: '2031-05-06', lastDay: '2031-05-06' })).toEqual(
      noErrors,
    )
    expect(errorsOf({ firstDay: '2031-05-07' }).firstDay).toBe(
      'O primeiro dia pode ser, no máximo, daqui a 365 dias.',
    )
  })

  it('refuses a last day before the first', () => {
    expect(errorsOf({ firstDay: '2030-05-08' }).lastDay).toBe(
      'O último dia não pode ser anterior ao primeiro.',
    )
  })

  it('refuses more than 180 days', () => {
    expect(errorsOf({ lastDay: '2030-11-01' })).toEqual(noErrors)
    expect(errorsOf({ lastDay: '2030-11-02' }).lastDay).toBe(
      'Uma ausência tem no máximo 180 dias. Para mais tempo, adicione outra.',
    )
  })

  it('refuses hours that end before they start or have passed', () => {
    const timed = { isAllDay: false }

    expect(
      errorsOf({ ...timed, startTime: '15:00', endTime: '15:00' }).endTime,
    ).toBe('A hora de fim tem de ser depois da hora de início.')
    expect(
      errorsOf({ ...timed, startTime: '09:00', endTime: '11:00' }).endTime,
    ).toBe('Estas horas já passaram.')
    expect(
      errorsOf({ ...timed, startTime: '09:00', endTime: '11:15' }),
    ).toEqual(noErrors)
  })

  it('ignores the hours of an absence of several days', () => {
    expect(
      errorsOf({
        isAllDay: false,
        lastDay: '2030-05-07',
        startTime: '15:00',
        endTime: '09:00',
      }),
    ).toEqual(noErrors)
  })
})

describe('toAbsenceDetails', () => {
  it('sends no times for whole days', () => {
    expect(toAbsenceDetails('new-id', draft)).toEqual({
      timeOffId: 'new-id',
      physiotherapistId: 'joana',
      firstDay: today,
      lastDay: today,
      startTime: null,
      endTime: null,
      reason: 'Férias',
    })
  })

  it('sends the times of one day, and no physiotherapist for the clinic', () => {
    const closure = { ...draft, who: wholeClinic, isAllDay: false }

    expect(toAbsenceDetails('new-id', closure)).toMatchObject({
      physiotherapistId: null,
      startTime: '09:00',
      endTime: '13:00',
    })
  })
})

describe('absencePeriodText', () => {
  const text = (startsAt, endsAt) => absencePeriodText(startsAt, endsAt, today)

  it('names one whole day', () => {
    expect(text('2030-06-09T23:00:00Z', '2030-06-10T23:00:00Z')).toBe(
      'Segunda-feira, 10 de junho',
    )
  })

  it('gives the first and last of several days', () => {
    expect(text('2030-06-09T23:00:00Z', '2030-06-14T23:00:00Z')).toBe(
      '10 a 14 de junho',
    )
  })

  it('counts a day the clocks change as one whole day', () => {
    expect(text('2030-03-31T00:00:00Z', '2030-03-31T23:00:00Z')).toBe(
      'Domingo, 31 de março',
    )
    expect(text('2030-10-26T23:00:00Z', '2030-10-28T00:00:00Z')).toBe(
      'Domingo, 27 de outubro',
    )
  })

  it('gives Lisbon times for part of a day', () => {
    expect(text('2030-06-10T13:30:00Z', '2030-06-10T18:30:00Z')).toBe(
      'Segunda-feira, 10 de junho, das 14:30 às 19:30',
    )
  })

  it('says the year when it is not this one', () => {
    expect(text('2031-01-01T00:00:00Z', '2031-01-02T00:00:00Z')).toBe(
      'Quarta-feira, 1 de janeiro de 2031',
    )
  })
})

describe('toAbsenceList', () => {
  const physiotherapists = [{ id: 'joana', full_name: 'Joana Sarmento' }]
  const row = (id, physiotherapistId, startsAt, endsAt, reason) => ({
    id,
    physiotherapist_id: physiotherapistId,
    starts_at: startsAt,
    ends_at: endsAt,
    reason,
  })

  it('names who is away and leaves out what has ended', () => {
    const rows = [
      row('ended', 'joana', '2030-05-06T07:00:00Z', now.toISOString(), 'Outro'),
      row('own', 'joana', '2030-06-09T23:00:00Z', '2030-06-10T23:00:00Z', 'X'),
      row('all', null, '2030-06-09T23:00:00Z', '2030-06-10T23:00:00Z', 'Y'),
    ]

    expect(toAbsenceList(rows, physiotherapists, now)).toEqual([
      {
        id: 'own',
        period: 'Segunda-feira, 10 de junho',
        who: 'Joana Sarmento',
        reason: 'X',
      },
      {
        id: 'all',
        period: 'Segunda-feira, 10 de junho',
        who: 'Toda a clínica',
        reason: 'Y',
      },
    ])
  })
})
