import { minutesPerRow } from '@/lib/agendaLayout'
import { absenceText, formatTimeRange } from '@/lib/agendaTexts'
import { classNames } from '@/lib/classNames'
import { formatLisbonTime } from '@/lib/time'
import { AppointmentStatus } from '@/pages/backoffice/AppointmentStatus'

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

const appointmentClasses = {
  confirmada: 'border-border-strong border-l-ink',
  por_registar: 'border-border-strong border-l-warning',
  concluida: 'border-border-strong border-l-border-strong',
  faltou: 'border-border-strong border-l-danger',
  cancelada: 'border-dashed border-border-strong text-ink-muted',
}

function AppointmentEntry({ entry, showName }) {
  const cancelled = entry.status === 'cancelada'

  return (
    <article
      className={classNames(
        'h-full rounded-control border border-l-4 bg-surface px-2 py-2 md:py-0.5',
        appointmentClasses[entry.status],
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <p className="text-small font-bold tabular-nums">
          <time dateTime={entry.startsAt}>{formatLisbonTime(entry.start)}</time>
          {'–'}
          <time dateTime={entry.endsAt}>{formatLisbonTime(entry.end)}</time>
        </p>
        <AppointmentStatus status={entry.status} />
      </div>
      <p
        className={classNames(
          'font-bold wrap-anywhere',
          cancelled && 'line-through',
        )}
      >
        {entry.patientName}
      </p>
      <p className="text-small wrap-anywhere">{entry.serviceName}</p>
      <PersonName person={entry.person} showName={showName} />
    </article>
  )
}

function AbsenceEntry({ entry, showName }) {
  return (
    <div className="h-full rounded-control stripes-absent p-1">
      <div className="inline-block rounded-control bg-surface px-2 py-0.5">
        <p className="text-small font-bold wrap-anywhere">
          {absenceText(entry.absence)}
        </p>
        {!entry.absence.wholeClinic && (
          <PersonName person={entry.person} showName={showName} />
        )}
      </div>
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
