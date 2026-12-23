import { Link } from 'react-router'
import { agendaPath, dayView, weekView } from '@/lib/agendaAddress'
import { agendaChoiceClasses } from '@/pages/backoffice/agenda/agendaChoiceClasses'

const views = [
  { view: dayView, label: 'Dia' },
  { view: weekView, label: 'Semana' },
]

export function ViewSwitch({ shownView, lisbonDay, physiotherapistId }) {
  return (
    <nav aria-label="Vista da agenda" className="-my-1.5">
      <ul className="flex gap-2">
        {views.map(({ view, label }) => (
          <li key={view}>
            <Link
              to={agendaPath({ lisbonDay, physiotherapistId, view })}
              preventScrollReset
              aria-current={shownView === view ? 'true' : undefined}
              className={agendaChoiceClasses}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
