import { BookingLink } from '@/components/BookingLink'
import { Link } from '@/components/Link'
import { pricesContactPage } from '@/lib/publicPages'

export function BookOrViewContacts() {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <BookingLink />
      <Link
        to={pricesContactPage.path}
        className="inline-flex min-h-12 items-center"
      >
        {pricesContactPage.label}
      </Link>
    </div>
  )
}
