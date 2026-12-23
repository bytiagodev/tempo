import { minutesPerRow } from '@/lib/agendaLayout'
import { formatTimeRange } from '@/lib/agendaTexts'
import { classNames } from '@/lib/classNames'
import { formatLisbonTime } from '@/lib/time'
import {
  AbsenceLabel,
  AppointmentCard,
} from '@/pages/backoffice/agenda/AgendaEntries'

const rowsPerHour = 60 / minutesPerRow
const rowsPerHourLabel = 4

function placement(columnLines, rowLines) {
  return {
    '--column': columnLines.join(' / '),
    '--row': rowLines.join(' / '),
  }
}

const placedClasses =
  'min-w-0 md:[grid-column:var(--column)] md:[grid-row:var(--row)]'

function PersonName({ person, showName }) {
  if (!showName) return null

  return <p className="text-small wrap-anywhere md:sr-only">{person.name}</p>
}

function AppointmentEntry({ entry, showName }) {
  return (
    <AppointmentCard appointment={entry}>
      <PersonName person={entry.person} showName={showName} />
    </AppointmentCard>
  )
}

function AbsenceEntry({ entry, showName }) {
  return (
    <div className="h-full rounded-control stripes-absent p-1">
      <AbsenceLabel absence={entry.absence}>
        {!entry.absence.wholeClinic && (
          <PersonName person={entry.person} showName={showName} />
        )}
      </AbsenceLabel>
    </div>
  )
}

function FreeEntry({ entry, showName }) {
  return (
    <div className="h-full px-2 py-0.5 text-small text-ink-muted tabular-nums">
      <p>Livre {formatTimeRange(entry)}</p>
      <PersonName person={entry.person} showName={showName} />
    </div>
  )
}

const entryComponents = {
  appointment: AppointmentEntry,
  absence: AbsenceEntry,
  free: FreeEntry,
}

function isRepeatedOnNarrow(entry, showName) {
  if (!showName) return false
  if (entry.kind === 'free') return true
  return (
    entry.kind === 'absence' &&
    entry.absence.wholeClinic &&
    entry.personIndex > 0
  )
}

function entryKey(entry) {
  return `${entry.person.id}-${entry.kind}-${entry.id ?? entry.start}`
}

export function DayTimeline({ layout, showName }) {
  const { columns, entries, hourMarks, rowCount, lastColumnLine } = layout

  return (
    <div className="relative md:grid md:[grid-auto-rows:minmax(0.5rem,auto)] md:[grid-template-columns:var(--columns)]">
      {hourMarks.map((mark) => (
        <div
          key={mark.instant}
          aria-hidden="true"
          style={placement(
            [1, lastColumnLine],
            [mark.rowLine, mark.rowLine + rowsPerHour],
          )}
          className="pointer-events-none hidden border-t border-border md:[grid-column:var(--column)] md:[grid-row:var(--row)] md:block"
        />
      ))}
      {columns.map(({ person, columnLines, offHourRows }) =>
        offHourRows.map((rowLines) => (
          <div
            key={`${person.id}-${rowLines[0]}`}
            aria-hidden="true"
            data-off-hours
            style={placement(columnLines, rowLines)}
            className="hidden border-x border-surface bg-background-alt md:[grid-column:var(--column)] md:[grid-row:var(--row)] md:block"
          />
        )),
      )}
      {hourMarks.map((mark) => (
        <span
          key={mark.instant}
          aria-hidden="true"
          style={placement(
            [1, 2],
            [
              mark.rowLine,
              Math.min(mark.rowLine + rowsPerHourLabel, rowCount + 1),
            ],
          )}
          className="hidden text-small text-ink-muted tabular-nums md:[grid-column:var(--column)] md:[grid-row:var(--row)] md:block"
        >
          {formatLisbonTime(mark.instant)}
        </span>
      ))}
      <ol
        aria-label="Agenda do dia"
        className="flex flex-col gap-2 md:contents"
      >
        {entries.map((entry) => {
          const Entry = entryComponents[entry.kind]

          return (
            <li
              key={entryKey(entry)}
              data-kind={entry.kind}
              style={placement(entry.columnLines, entry.rowLines)}
              className={classNames(
                placedClasses,
                'md:px-1.5 md:py-px',
                isRepeatedOnNarrow(entry, showName) && 'max-md:hidden',
              )}
            >
              <Entry entry={entry} showName={showName} />
            </li>
          )
        })}
      </ol>
    </div>
  )
}
