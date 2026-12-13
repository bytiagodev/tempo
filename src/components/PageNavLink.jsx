import { NavLink } from 'react-router'
import { classNames } from '@/lib/classNames'

const pageNavLinkClasses =
  'flex min-h-12 items-center border-y-4 border-transparent hover:border-b-border-strong aria-[current=page]:border-b-ink'

const sizeClasses = {
  bar: 'text-body-ui font-medium',
  menu: 'w-fit py-1 font-display text-heading-2',
}

export function PageNavLink({ page, size = 'bar' }) {
  return (
    <NavLink
      to={page.path}
      end
      className={classNames(pageNavLinkClasses, sizeClasses[size])}
    >
      {page.label}
    </NavLink>
  )
}
