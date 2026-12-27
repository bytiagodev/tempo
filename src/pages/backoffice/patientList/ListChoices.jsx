import { Link } from 'react-router'
import { agendaChoiceClasses } from '@/pages/backoffice/agenda/agendaChoiceClasses'

export function ListChoices({ label, choices, chosenValue, addressOf }) {
  return (
    <nav
      aria-label={label}
      className="flex flex-wrap items-center gap-x-3 gap-y-2"
    >
      <span aria-hidden="true" className="text-small font-bold">
        {label}
      </span>
      <ul className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <li key={choice.value}>
            <Link
              to={addressOf(choice.value)}
              preventScrollReset
              aria-current={choice.value === chosenValue ? 'true' : undefined}
              className={agendaChoiceClasses}
            >
              {choice.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
