import { Link } from 'react-router'
import { PhoneLink } from '@/components/PhoneLink'
import { bookingPath } from '@/lib/bookingSteps'
import { choiceClasses } from '@/lib/choiceClasses'
import { classNames } from '@/lib/classNames'
import { formatPrice } from '@/lib/money'
import { offersAssessment } from '@/lib/services'

export function ServiceStep({ services }) {
  if (services.length === 0) {
    return (
      <p className="text-lead">
        De momento, não é possível marcar online. Para marcar,{' '}
        <PhoneLink className="font-bold" />.
      </p>
    )
  }

  return (
    <>
      {offersAssessment(services) && (
        <p className="mb-6 text-lead">Primeira vez? Comece pela avaliação.</p>
      )}
      <ul className="flex flex-col gap-4">
        {services.map((service) => (
          <li key={service.id}>
            <ServiceChoice service={service} />
          </li>
        ))}
      </ul>
    </>
  )
}

function ServiceChoice({ service }) {
  const { id, name, description, duration_minutes, price_cents } = service

  return (
    <Link
      to={bookingPath({ serviceId: id })}
      className={classNames(choiceClasses, 'px-4 py-4')}
    >
      <span className="flex items-baseline justify-between gap-4">
        <span className="font-display text-heading-3">{name}</span>
        <span className="font-display text-heading-3 whitespace-nowrap tabular-nums">
          {formatPrice(price_cents)}
        </span>
      </span>
      <span className="mt-1 block">{duration_minutes} min</span>
      {description && <span className="block">{description}</span>}
    </Link>
  )
}
