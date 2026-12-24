import { Link } from '@/components/Link'
import { formatMobilePhone, phoneHref } from '@/lib/contactLinks'

export function CallPatientNotice({ phone, children }) {
  return (
    <p className="bg-background-alt px-4 py-2">
      {children} Ligue para o{' '}
      <Link
        href={phoneHref(phone)}
        className="inline-flex min-h-10 items-center font-bold whitespace-nowrap tabular-nums"
      >
        {formatMobilePhone(phone)}
      </Link>
      .
    </p>
  )
}
