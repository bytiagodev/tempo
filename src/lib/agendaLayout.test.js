import { describe, expect, it } from 'vitest'
import { assignLanes, columnTemplate, layoutDay } from '@/lib/agendaLayout'

const hour = 60 * 60 * 1000
const at = (hours) => Date.UTC(2026, 11, 18) + hours * hour

function span(start, end, extra = {}) {
  return { start: at(start), end: at(end), ...extra }
}

function person(extra = {}) {
  return {
    id: 'joana',
    hours: [span(9, 13), span(14.5, 19.5)],
    appointments: [],
    absences: [],
    free: [],
    ...extra,
  }
}

describe('assignLanes', () => {
  it('keeps one lane when nothing overlaps, even back to back', () => {
    const { laneCount } = assignLanes([span(9, 10), span(10, 11)])

    expect(laneCount).toBe(1)
  })

  it('puts a cancelled appointment beside the one that took its time', () => {
    const cancelled = span(9, 10, { status: 'cancelada', id: 'old' })
    const booked = span(9, 10, { status: 'confirmada', id: 'new' })
    const later = span(11, 12, { id: 'later' })

    const { laneCount, placed } = assignLanes([cancelled, booked, later])

    expect(laneCount).toBe(2)
    expect(
      placed.map(({ item, firstLane, endLane }) => [
        item.id,
        firstLane,
        endLane,
      ]),
    ).toEqual([
      ['new', 0, 1],
      ['old', 1, 2],
      ['later', 0, 2],
    ])
  })
})

describe('layoutDay', () => {
  it('rows count five minutes from the first whole hour', () => {
    const layout = layoutDay([
      person({
        appointments: [span(9.75, 10.5, { id: 'a', status: 'confirmada' })],
      }),
    ])

    expect(layout.entries[0].rowLines).toEqual([10, 19])
    expect(layout.rowCount).toBe(132)
    expect(layout.hourMarks).toHaveLength(11)
  })

  it('stretches to an appointment outside working hours', () => {
    const layout = layoutDay([
      person({
        appointments: [span(8, 8.75, { id: 'a', status: 'confirmada' })],
      }),
    ])

    expect(layout.entries[0].rowLines).toEqual([1, 10])
  })

  it('shades the hours outside each person\u2019s own', () => {
    const [column] = layoutDay([person()]).columns

    expect(column.offHourRows).toEqual([
      [49, 67],
      [127, 133],
    ])
  })

  it('gives each person their own column', () => {
    const layout = layoutDay([person(), person({ id: 'duarte' })])

    expect(layout.columns.map((column) => column.columnLines)).toEqual([
      [2, 3],
      [3, 4],
    ])
    expect(layout.lastColumnLine).toBe(4)
  })

  it('cuts an absence to the hours shown', () => {
    const layout = layoutDay([person({ absences: [span(0, 24)] })])

    expect(layout.entries[0].rowLines).toEqual([1, layout.rowCount + 1])
  })

  it('has nothing to draw when nobody works and nothing is booked', () => {
    expect(layoutDay([person({ hours: [] })])).toBeNull()
  })
})

describe('columnTemplate', () => {
  it('gives each person the same width, split into their lanes', () => {
    expect(columnTemplate([{ laneCount: 1 }, { laneCount: 2 }])).toBe(
      '3.5rem repeat(1, minmax(0, 1fr)) repeat(2, minmax(0, 0.5fr))',
    )
  })
})
