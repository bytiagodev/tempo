import { Link as RouterLink } from 'react-router'
import { buttonClasses } from '@/lib/buttonClasses'

export function ButtonLink({
  variant,
  density,
  className,
  children,
  ...linkProps
}) {
  return (
    <RouterLink
      className={buttonClasses({ variant, density, className })}
      {...linkProps}
    >
      {children}
    </RouterLink>
  )
}
