import { Link } from '@/components/Link'
import { bookingPath } from '@/lib/bookingSteps'
import { formatLisbonDay, formatLisbonTime } from '@/lib/time'
import { SummaryList, SummaryRow } from '@/pages/booking/SummaryList'

function listChoices({ service, physiotherapist, day, slot }) {
  const lisbonDay = day?.lisbonDay
  const time = slot && formatLisbonTime(slot)
  const choices = [
    {
      term: 'Serviço',
      value: service.name,
      changeTarget: 'o serviço',
      changePath: bookingPath(),
    },
  ]

  if (physiotherapist) {
    choices.push({
      term: 'Fisioterapeuta',
      value: physiotherapist.full_name,
      changeTarget: 'a escolha de fisioterapeuta',
      changePath: bookingPath({ serviceId: service.id, lisbonDay, time }),
    })
  }

  if (day) {
    choices.push({
      term: 'Dia',
      value: formatLisbonDay(lisbonDay),
      changeTarget: 'o dia',
      changePath: bookingPath({
        serviceId: service.id,
        physiotherapistId: physiotherapist?.id,
      }),
    })
  }

  if (slot) {
    choices.push({
      term: 'Hora',
      value: time,
      changeTarget: 'a hora',
      changePath: bookingPath({
        serviceId: service.id,
        physiotherapistId: physiotherapist?.id,
        lisbonDay,
      }),
    })
  }

  return choices
}

export function ChoiceSummary({ service, physiotherapist, day, slot }) {
  return (
    <SummaryList label="As suas escolhas">
      {listChoices({ service, physiotherapist, day, slot }).map(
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
