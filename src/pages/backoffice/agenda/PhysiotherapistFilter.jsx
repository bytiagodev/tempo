import { Link } from 'react-router'
import { agendaPath } from '@/lib/agendaAddress'
import { shortPersonName } from '@/lib/agendaTexts'
import { agendaChoiceClasses } from '@/pages/backoffice/agenda/agendaChoiceClasses'
import { ResponsiveLabel } from '@/pages/backoffice/agenda/ResponsiveLabel'

function Choice({ address, chosen, label, children }) {
  return (
    <li>
      <Link
        to={agendaPath(address)}
        preventScrollReset
        aria-label={label}
        aria-current={chosen ? 'true' : undefined}
        className={agendaChoiceClasses}
      >
        {children}
      </Link>
    </li>
  )
}

export function PhysiotherapistFilter({
  lisbonDay,
  view,
  people,
  chosenId,
  offerEveryone,
}) {
  return (
    <nav aria-label="Fisioterapeuta" className="max-md:order-3 max-md:w-full">
      <ul className="flex flex-wrap gap-2">
        {offerEveryone && (
          <Choice address={{ lisbonDay, view }} chosen={chosenId === null}>
            Todos
          </Choice>
        )}
        {people.map((person) => (
          <Choice
            key={person.id}
            address={{ lisbonDay, physiotherapistId: person.id, view }}
            chosen={chosenId === person.id}
            label={person.name}
          >
            <ResponsiveLabel
              full={person.name}
              short={shortPersonName(person, people)}
              fullFrom={offerEveryone ? 'md' : 'xl'}
            />
          </Choice>
        ))}
      </ul>
    </nav>
  )
}
