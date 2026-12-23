import { Link } from 'react-router'
import { agendaPath } from '@/lib/agendaAddress'

function Choice({ lisbonDay, physiotherapistId, chosen, children }) {
  return (
    <li>
      <Link
        to={agendaPath({ lisbonDay, physiotherapistId })}
        preventScrollReset
        aria-current={chosen ? 'true' : undefined}
        className="flex min-h-10 items-center rounded-control border border-border-strong px-3 text-body-ui hover:border-ink aria-[current=true]:border-ink aria-[current=true]:field-accent aria-[current=true]:font-bold"
      >
        {children}
      </Link>
    </li>
  )
}

export function PhysiotherapistFilter({ lisbonDay, people, chosenId }) {
  return (
    <nav aria-label="Fisioterapeuta">
      <ul className="flex flex-wrap gap-2">
        <Choice lisbonDay={lisbonDay} chosen={chosenId === null}>
          Todos
        </Choice>
        {people.map((person) => (
          <Choice
            key={person.id}
            lisbonDay={lisbonDay}
            physiotherapistId={person.id}
            chosen={chosenId === person.id}
          >
            {person.name}
          </Choice>
        ))}
      </ul>
    </nav>
  )
}
