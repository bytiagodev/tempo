import { Link } from '@/components/Link'
import { classNames } from '@/lib/classNames'
import { practice } from '@/lib/practice'

export function PhoneLink({ className }) {
  return (
    <Link
      href={practice.phone.href}
      className={classNames(
        'touch-area whitespace-nowrap tabular-nums',
        className,
      )}
    >
      {practice.phone.label}
    </Link>
  )
}
