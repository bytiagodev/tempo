import { textButtonClasses } from '@/lib/buttonClasses'
import { panelHeadingClasses } from '@/lib/headingClasses'

function AbsenceRow({ absence, onRemove }) {
  const { period, who, reason } = absence

  return (
    <li className="flex flex-col items-start gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 wrap-anywhere">
        <p className="font-bold">{period}</p>
        <p>
          {who}
          {reason && `, ${reason}`}
        </p>
      </div>
      <button
        type="button"
        aria-label={`Remover a ausência: ${who}, ${period}`}
        onClick={onRemove}
        className={`-mx-1 ${textButtonClasses}`}
      >
        Remover
      </button>
    </li>
  )
}

export function AbsenceList({ absences, onRemove }) {
  return (
    <section aria-labelledby="coming-absences-heading">
      <h2
        id="coming-absences-heading"
        className={`mb-2 ${panelHeadingClasses.backoffice}`}
      >
        Marcadas
      </h2>
      {absences.length === 0 ? (
        <p className="text-ink-muted">Não há ausências marcadas.</p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {absences.map((absence) => (
            <AbsenceRow
              key={absence.id}
              absence={absence}
              onRemove={() => onRemove(absence)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
