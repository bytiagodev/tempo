import { formatPrice } from '@/lib/money'
import { comparePackWithSingleSessions } from '@/lib/services'

export function PriceList({ services }) {
  return (
    <ul className="flex flex-col gap-8">
      {services.map((service) => (
        <PriceListItem
          key={service.id}
          service={service}
          packComparison={comparePackWithSingleSessions(service, services)}
        />
      ))}
    </ul>
  )
}

function PriceListItem({ service, packComparison }) {
  const { name, description, duration_minutes, session_count, price_cents } =
    service
  const duration =
    session_count > 1
      ? `${session_count} sessões de ${duration_minutes} min`
      : `${duration_minutes} min`

  return (
    <li>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-lead font-bold">{name}</span>
        <span className="font-display text-heading-1 whitespace-nowrap tabular-nums">
          {formatPrice(price_cents)}
        </span>
      </div>
      <p className="max-w-reading">
        {duration}
        {description && `. ${description}`}
      </p>
      {packComparison && (
        <p className="max-w-reading">
          Fica a {formatPrice(packComparison.sessionPriceCents)} por sessão:
          menos {formatPrice(packComparison.savingCents)} do que pagar uma a
          uma.
        </p>
      )}
    </li>
  )
}
