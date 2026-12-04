import { Link as RouterLink } from 'react-router'
import { classNames } from '@/lib/classNames'

const linkClasses =
  'rounded-control text-primary underline underline-offset-4 hover:bg-primary-tint hover:decoration-2'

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
