import { Link } from 'react-router'
import { BookingLink } from '@/components/BookingLink'
import { choiceClasses } from '@/lib/choiceClasses'
import { classNames } from '@/lib/classNames'
import { formatPrice } from '@/lib/money'

export function NextFreeTimes({
  firstVisit: { service, freeTimes },
  isLoading,
}) {
  const hasFreeTimes = freeTimes.length > 0

  return (
    <div className="lg:w-[34%]">
      <div className={classNames('mb-4', isLoading && 'min-h-72')}>
        <h2 className="mb-1 font-display text-heading-3">
          {hasFreeTimes ? 'Próximas vagas' : 'Marcação online'}
        </h2>
        {service && (
          <p className="mb-4">
            {service.name}, {service.duration_minutes} min,{' '}
            <span className="font-bold whitespace-nowrap">
              {formatPrice(service.price_cents)}
            </span>
          </p>
        )}
        {hasFreeTimes ? (
          <FreeTimeRows freeTimes={freeTimes} />
        ) : (
          <p>Veja os horários livres e escolha o dia e a hora.</p>
        )}
      </div>
      <BookingLink />
    </div>
  )
}

function FreeTimeRows({ freeTimes }) {
  return (
    <ul aria-label="Próximas vagas para avaliação" className="grid gap-2">
      {freeTimes.map(({ slot, dayLabel, time, path }) => (
        <li key={slot}>
          <Link to={path} className={classNames(choiceClasses, 'px-4')}>
            <span className="flex items-baseline justify-between gap-4">
              <span>{dayLabel}</span>{' '}
              <span className="text-heading-3 tabular-nums">{time}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
