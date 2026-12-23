import { personSummary } from '@/lib/agendaTexts'
import { classNames } from '@/lib/classNames'

const timeRange = /(\d{2}:\d{2}–\d{2}:\d{2})/

function keepTimeRangesWhole(line) {
  return line.split(timeRange).map((part, index) =>
    timeRange.test(part) ? (
      <span key={index} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  )
}

export function PeopleHeader({ columns }) {
  return (
    <ul
      aria-label="Horários do dia"
      className={classNames(
        'grid items-start gap-x-3 gap-y-2 md:[grid-template-columns:var(--columns)] md:gap-0',
        columns.length > 1 && 'max-md:grid-cols-2',
      )}
    >
      {columns.map(({ person, columnLines }) => (
        <li
          key={person.id}
          style={{ '--column': columnLines.join(' / ') }}
          className="min-w-0 md:[grid-column:var(--column)] md:[grid-row:1] md:px-1.5"
        >
          <p className="font-bold wrap-anywhere">{person.name}</p>
          {personSummary(person).map((line, index) => (
            <p
              key={index}
              className="text-small wrap-anywhere text-ink-muted tabular-nums"
            >
              {keepTimeRangesWhole(line)}
            </p>
          ))}
        </li>
      ))}
    </ul>
  )
}
