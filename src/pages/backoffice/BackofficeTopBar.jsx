import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { backofficePath } from '@/lib/returnAddress'
import { BackofficeAccount } from '@/pages/backoffice/BackofficeAccount'
import { BackofficeMenu } from '@/pages/backoffice/BackofficeMenu'

export function BackofficeTopBar({ staff, entries }) {
  return (
    <header className="flex items-center justify-between gap-3 border-b-2 border-ink px-gutter py-2 lg:hidden">
      <Link
        to={backofficePath}
        className="flex min-h-12 items-center rounded-control"
      >
        <Logo />
      </Link>
      {entries.length > 0 ? (
        <BackofficeMenu staff={staff} entries={entries} />
      ) : (
        <BackofficeAccount staff={staff} />
      )}
    </header>
  )
}
