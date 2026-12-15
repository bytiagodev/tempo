import { Link } from '@/components/Link'
import { bookingPath } from '@/lib/bookingSteps'
import { formatLisbonDay, formatLisbonTime } from '@/lib/time'
import { SummaryList, SummaryRow } from '@/pages/booking/SummaryList'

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
    <SummaryList label="As suas escolhas">
      {listChoices({ service, day, slot }).map(
        ({ term, value, changeTarget, changePath }) => (
          <SummaryRow
            key={term}
            term={term}
            value={value}
            action={
              <Link
                to={changePath}
                className="inline-flex min-h-12 items-center pl-2"
              >
                Alterar <span className="sr-only">{changeTarget}</span>
              </Link>
            }
          />
        ),
      )}
    </SummaryList>
  )
}
