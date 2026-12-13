import { Link as RouterLink } from 'react-router'
import { classNames } from '@/lib/classNames'

const linkClasses =
  'rounded-control text-action-ink underline underline-offset-4 hover:text-ink hover:decoration-3'

export function Link({ href, className, children, ...linkProps }) {
  const combinedClasses = classNames(linkClasses, className)

  if (href) {
    return (
      <a href={href} className={combinedClasses} {...linkProps}>
        {children}
      </a>
    )
  }

  return (
    <RouterLink className={combinedClasses} {...linkProps}>
      {children}
    </RouterLink>
  )
}
