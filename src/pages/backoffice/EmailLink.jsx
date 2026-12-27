import { Link } from '@/components/Link'
import { emailHref } from '@/lib/contactLinks'

export function EmailLink({ email }) {
  const domainStart = email.includes('@')
    ? email.lastIndexOf('@')
    : email.length

  return (
    <Link
      href={emailHref(email)}
      aria-label={email}
      className="inline-flex min-h-10 items-center"
    >
      <span className="min-w-0 wrap-anywhere">
        {email.slice(0, domainStart)}
        <wbr />
        {email.slice(domainStart)}
      </span>
    </Link>
  )
}
