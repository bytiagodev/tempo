import { Link as RouterLink } from 'react-router'
import { buttonClasses } from '@/lib/buttonClasses'

export function ButtonLink({
  href,
  variant,
  density,
  className,
  children,
  ...linkProps
}) {
  const combinedClasses = buttonClasses({ variant, density, className })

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
