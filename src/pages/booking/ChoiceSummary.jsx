import { Link } from '@/components/Link'
import { bookingPath } from '@/lib/bookingSteps'
import { formatLisbonDay, formatLisbonTime } from '@/lib/time'

function listChoices({ service, day, slot }) {
  const choices = [
    {
      term: 'Serviço',
      value: service.name,
      changeTarget: 'o serviço',
      changePath: bookingPath(),
    },
  ]

  if (day) {
    choices.push({
      term: 'Dia',
      value: formatLisbonDay(day.lisbonDay),
      changeTarget: 'o dia',
      changePath: bookingPath({ serviceId: service.id }),
    })
  }

  if (slot) {
    choices.push({
      term: 'Hora',
      value: formatLisbonTime(slot),
      changeTarget: 'a hora',
      changePath: bookingPath({
        serviceId: service.id,
        lisbonDay: day.lisbonDay,
      }),
    })
  }

  return choices
}

export function ChoiceSummary({ service, day, slot }) {
  return (
    <section
      aria-label="As suas escolhas"
      className="mb-8 rounded-card bg-background-alt px-4 py-2"
    >
      <dl className="divide-y divide-border">
        {listChoices({ service, day, slot }).map((choice) => (
          <ChoiceSummaryRow key={choice.term} {...choice} />
        ))}
      </dl>
    </section>
  )
}

function ChoiceSummaryRow({ term, value, changeTarget, changePath }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 py-2">
      <dt className="text-small text-ink-muted">{term}</dt>
      <dd className="col-start-1 font-bold first-letter:uppercase">{value}</dd>
      <dd className="col-start-2 row-span-2 row-start-1">
        <Link
          to={changePath}
          className="inline-flex min-h-12 items-center px-2"
        >
          Alterar <span className="sr-only">{changeTarget}</span>
        </Link>
      </dd>
    </div>
  )
}
