import { personSummary } from '@/lib/agendaTexts'
import { classNames } from '@/lib/classNames'
import { SummaryLines } from '@/pages/backoffice/agenda/SummaryLines'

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
          <SummaryLines lines={personSummary(person)} />
        </li>
      ))}
    </ul>
  )
}
