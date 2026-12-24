import { Link } from 'react-router'
import { agendaPath } from '@/lib/agendaAddress'
import { columnTemplate, minutesPerRow } from '@/lib/agendaLayout'
import { formatHourMark, personSummary } from '@/lib/agendaTexts'
import { classNames } from '@/lib/classNames'
import {
  formatLisbonDay,
  formatLisbonShortDay,
  formatLisbonWeekdayName,
} from '@/lib/time'
import {
  AbsenceLabel,
  AppointmentCard,
} from '@/pages/backoffice/agenda/AgendaEntries'
import { SummaryLines } from '@/pages/backoffice/agenda/SummaryLines'

const rowsPerHour = 60 / minutesPerRow
const rowsPerHourLabel = 4
const axisColumn = 1

function placement(column, rowLines) {
  return { gridColumn: column, gridRow: rowLines.join(' / ') }
}

function templateFor(dayCount) {
  const columns = Array.from({ length: dayCount }, () => ({ laneCount: 1 }))

  return { gridTemplateColumns: columnTemplate(columns, '2.75rem') }
}

function DayHeading({ day, today, physiotherapistId }) {
  const isToday = day.lisbonDay === today
  const { state } = day.person

  return (
    <li
      className={classNames(
        'min-w-0 border-t-4 px-1 pt-1',
        isToday ? 'border-ink' : 'border-transparent',
      )}
    >
      <Link
        to={agendaPath({ lisbonDay: day.lisbonDay, physiotherapistId })}
        aria-current={isToday ? 'date' : undefined}
        className="flex min-h-10 flex-col rounded-control hover:underline"
      >
        <span className="font-bold">
          {formatLisbonWeekdayName(day.lisbonDay)}
        </span>{' '}
        <span className="text-small tabular-nums">
          {formatLisbonShortDay(day.lisbonDay)}
        </span>
        {isToday && (
          <>
            {' '}
            <span className="text-small font-bold">Hoje</span>
          </>
        )}
      </Link>
      {state !== 'inactive' && (
        <SummaryLines lines={personSummary(day.person)} />
      )}
    </li>
  )
}

function CellEntry({ entry }) {
  if (entry.kind === 'absence') {
    const { startsEarlier, endsLater } = entry.absence
    const saidByTheHeading = startsEarlier && endsLater

    return (
      <div className={saidByTheHeading ? 'sr-only' : undefined}>
        <AbsenceLabel absence={entry.absence} />
      </div>
    )
  }

  return <AppointmentCard appointment={entry} compact />
}

function Cell({ cell, column }) {
  return (
    <ul
      style={placement(column, cell.rowLines)}
      className={classNames(
        'flex min-w-0 flex-col gap-0.5 px-0.5 py-px',
        cell.away && 'rounded-control stripes-absent p-0.5',
      )}
    >
      {cell.entries.map((entry) => (
        <li
          key={`${entry.kind}-${entry.id ?? entry.start}`}
          data-kind={entry.kind}
          className={cell.away ? undefined : 'flex-1'}
        >
          <CellEntry entry={entry} />
        </li>
      ))}
    </ul>
  )
}

function Timeline({ days, layout }) {
  const { columns, cells, hourMarks, rowCount } = layout
  const dayColumn = (index) => axisColumn + 1 + index

  return (
    <div
      style={templateFor(days.length)}
      className="grid [grid-auto-rows:minmax(0.5625rem,auto)]"
    >
      {hourMarks.map((mark) => (
        <div
          key={mark.instant}
          aria-hidden="true"
          style={placement('1 / -1', [
            mark.rowLine,
            mark.rowLine + rowsPerHour,
          ])}
          className="pointer-events-none border-t border-border"
        />
      ))}
      {columns.map((column, index) =>
        column.offHourRows.map((rowLines) => (
          <div
            key={`${days[index].lisbonDay}-${rowLines[0]}`}
            aria-hidden="true"
            data-off-hours
            style={placement(dayColumn(index), rowLines)}
            className="border-x border-surface bg-background-alt"
          />
        )),
      )}
      {hourMarks.map((mark) => (
        <span
          key={mark.instant}
          aria-hidden="true"
          style={placement(axisColumn, [
            mark.rowLine,
            Math.min(mark.rowLine + rowsPerHourLabel, rowCount + 1),
          ])}
          className="text-small text-ink-muted tabular-nums"
        >
          {formatHourMark(mark.instant)}
        </span>
      ))}
      {days.map((day, index) => (
        <section
          key={day.lisbonDay}
          aria-label={formatLisbonDay(day.lisbonDay)}
          className="contents"
        >
          {cells[index].map((cell) => (
            <Cell
              key={cell.rowLines[0]}
              cell={cell}
              column={dayColumn(index)}
            />
          ))}
        </section>
      ))}
    </div>
  )
}

export function WeekGrid({
  days,
  layout,
  personName,
  today,
  physiotherapistId,
}) {
  return (
    <div
      role="group"
      aria-label={`Semana de ${personName}`}
      className="flex flex-col gap-2"
    >
      <ul
        aria-label="Dias da semana"
        style={templateFor(days.length)}
        className="sticky top-0 z-10 grid items-start border-b border-border bg-surface pb-1"
      >
        <li aria-hidden="true" />
        {days.map((day) => (
          <DayHeading
            key={day.lisbonDay}
            day={day}
            today={today}
            physiotherapistId={physiotherapistId}
          />
        ))}
      </ul>
      {layout && <Timeline days={days} layout={layout} />}
    </div>
  )
}
