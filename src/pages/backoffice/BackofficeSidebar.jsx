import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { backofficePath } from '@/lib/returnAddress'
import { BackofficeAccount } from '@/pages/backoffice/BackofficeAccount'
import { BackofficeNav } from '@/pages/backoffice/BackofficeNav'

export function BackofficeSidebar({ staff, entries }) {
  return (
    <div className="hidden border-r-2 border-ink lg:block">
      <div className="sticky top-0 flex max-h-dvh flex-col gap-6 overflow-y-auto px-4 py-4">
        <Link
          to={backofficePath}
          className="flex min-h-12 items-center rounded-control"
        >
          <Logo />
        </Link>
        <BackofficeAccount staff={staff} />
        <BackofficeNav entries={entries} label="Gestão" />
      </div>
    </div>
  )
}
