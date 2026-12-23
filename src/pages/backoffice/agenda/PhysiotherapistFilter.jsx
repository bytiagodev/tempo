import { Link } from 'react-router'
import { agendaPath } from '@/lib/agendaAddress'
import { shortPersonName } from '@/lib/agendaTexts'

function Choice({ lisbonDay, physiotherapistId, chosen, label, children }) {
  return (
    <li>
      <Link
        to={agendaPath({ lisbonDay, physiotherapistId })}
        preventScrollReset
        aria-label={label}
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
    <nav aria-label="Fisioterapeuta" className="max-md:order-3 max-md:w-full">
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
            label={person.name}
          >
            <span className="md:hidden">{shortPersonName(person, people)}</span>
            <span className="max-md:hidden">{person.name}</span>
          </Choice>
        ))}
      </ul>
    </nav>
  )
}
