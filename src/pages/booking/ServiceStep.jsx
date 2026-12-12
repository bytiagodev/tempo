import { Link } from 'react-router'
import { PhoneLink } from '@/components/PhoneLink'
import { bookingPath } from '@/lib/bookingSteps'
import { choiceClasses } from '@/lib/choiceClasses'
import { formatPrice } from '@/lib/money'

export function ServiceStep({ services }) {
  if (services.length === 0) {
    return (
      <p>
        De momento, não é possível marcar online. Para marcar, ligue para o{' '}
        <PhoneLink className="inline-block py-2 font-bold" />.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-4">
      {services.map((service) => (
        <li key={service.id}>
          <ServiceChoice service={service} />
        </li>
      ))}
    </ul>
  )
}

function ServiceChoice({ service }) {
  const { id, name, description, duration_minutes, price_cents } = service

  return (
    <Link to={bookingPath({ serviceId: id })} className={choiceClasses}>
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-lead font-bold text-primary">{name}</span>
        <span className="text-heading-3 font-bold whitespace-nowrap tabular-nums">
          {formatPrice(price_cents)}
        </span>
      </span>
      <span className="block">{duration_minutes} min</span>
      {description && <span className="block">{description}</span>}
    </Link>
  )
}
