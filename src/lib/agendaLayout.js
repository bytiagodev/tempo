export const minutesPerRow = 5

const millisecondsPerMinute = 60 * 1000
const rowDuration = minutesPerRow * millisecondsPerMinute
const hourDuration = 60 * millisecondsPerMinute
const axisColumns = 1

function visibleRange(people) {
  const spans = people.flatMap((person) => [
    ...person.hours,
    ...person.appointments,
  ])
  if (spans.length === 0) return null

  const start = Math.min(...spans.map((span) => span.start))
  const end = Math.max(...spans.map((span) => span.end))

  return {
    start: Math.floor(start / hourDuration) * hourDuration,
    end: Math.ceil(end / hourDuration) * hourDuration,
  }
}

function clip(span, range) {
  return {
    start: Math.max(span.start, range.start),
    end: Math.min(span.end, range.end),
  }
}

function lineOf(instant, range) {
  return Math.round((instant - range.start) / rowDuration) + 1
}

function rowsOf(span, range) {
  return [lineOf(span.start, range), lineOf(span.end, range)]
}

function isCancelled(item) {
  return item.status === 'cancelada'
}

function byPlace(first, second) {
  return (
    first.start - second.start ||
    Number(isCancelled(first)) - Number(isCancelled(second))
  )
}

export function assignLanes(items) {
  const clusters = []

  for (const item of [...items].sort(byPlace)) {
    let cluster = clusters.at(-1)
    if (!cluster || item.start >= cluster.end) {
      cluster = { end: item.end, laneEnds: [], placed: [] }
      clusters.push(cluster)
    }

    const freeLane = cluster.laneEnds.findIndex((end) => end <= item.start)
    const lane = freeLane < 0 ? cluster.laneEnds.length : freeLane
    cluster.laneEnds[lane] = item.end
    cluster.end = Math.max(cluster.end, item.end)
    cluster.placed.push({ item, lane })
  }

  const laneCount = Math.max(
    1,
    ...clusters.map((cluster) => cluster.laneEnds.length),
  )

  const placed = clusters.flatMap((cluster) =>
    cluster.placed.map(({ item, lane }) => {
      const isLast = lane === cluster.laneEnds.length - 1

      return {
        item,
        firstLane: lane,
        endLane: isLast ? laneCount : lane + 1,
      }
    }),
  )

  return { laneCount, placed }
}

function personItems(person, range) {
  const appointments = person.appointments.map((appointment) => ({
    ...appointment,
    kind: 'appointment',
  }))
  const absences = person.absences.map((absence) => ({
    ...absence,
    ...clip(absence, range),
    absence,
    kind: 'absence',
  }))
  const free = person.free.map((span) => ({ ...span, kind: 'free' }))

  return [...appointments, ...absences, ...free].filter(
    (item) => item.end > item.start,
  )
}

export function layoutDay(people) {
  const range = visibleRange(people)
  if (!range) return null

  const entries = []
  const columns = []
  let firstColumn = axisColumns + 1

  people.forEach((person, personIndex) => {
    const { laneCount, placed } = assignLanes(personItems(person, range))
    const rows = (span) => rowsOf(span, range)
    const offHours = subtractFromRange(range, person.hours)

    for (const { item, firstLane, endLane } of placed) {
      entries.push({
        ...item,
        person,
        personIndex,
        columnLines: [firstColumn + firstLane, firstColumn + endLane],
        rowLines: rows(item),
      })
    }

    columns.push({
      person,
      laneCount,
      columnLines: [firstColumn, firstColumn + laneCount],
      offHourRows: offHours.map(rows),
    })
    firstColumn += laneCount
  })

  entries.sort(
    (first, second) =>
      first.start - second.start ||
      first.personIndex - second.personIndex ||
      byPlace(first, second),
  )

  const hourMarks = []
  for (let mark = range.start; mark < range.end; mark += hourDuration) {
    hourMarks.push({ instant: mark, rowLine: lineOf(mark, range) })
  }

  return {
    columns,
    entries,
    hourMarks,
    rowCount: lineOf(range.end, range) - 1,
    lastColumnLine: firstColumn,
  }
}

function subtractFromRange(range, hours) {
  const gaps = []
  let cursor = range.start

  for (const hour of hours) {
    if (hour.start > cursor) gaps.push({ start: cursor, end: hour.start })
    cursor = Math.max(cursor, hour.end)
  }
  if (cursor < range.end) gaps.push({ start: cursor, end: range.end })

  return gaps
}

export function columnTemplate(columns, axisWidth = '3.5rem') {
  const tracks = columns.map(
    ({ laneCount }) => `repeat(${laneCount}, minmax(0, ${1 / laneCount}fr))`,
  )

  return [axisWidth, ...tracks].join(' ')
}
