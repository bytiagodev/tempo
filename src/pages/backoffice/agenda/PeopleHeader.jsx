import { personSummary } from '@/lib/agendaTexts'

export function PeopleHeader({ columns }) {
  return (
    <ul
      aria-label="Horários do dia"
      className="flex flex-col gap-2 md:grid md:[grid-template-columns:var(--columns)] md:items-start md:gap-0"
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
              {line}
            </p>
          ))}
        </li>
      ))}
    </ul>
  )
}
