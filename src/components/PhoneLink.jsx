import { Link } from '@/components/Link'
import { classNames } from '@/lib/classNames'
import { practice } from '@/lib/practice'

function linkText({ startsSentence, showsNumber }) {
  if (showsNumber) return practice.phone.label
  return startsSentence ? 'Ligue para a clínica' : 'ligue para a clínica'
}

export function PhoneLink({
  startsSentence = false,
  showsNumber = false,
  className,
}) {
  return (
    <Link
      href={practice.phone.href}
      className={classNames(
        'touch-area whitespace-nowrap tabular-nums',
        className,
      )}
    >
      {linkText({ startsSentence, showsNumber })}
    </Link>
  )
}
