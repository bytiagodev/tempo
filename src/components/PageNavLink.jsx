import { NavLink } from 'react-router'

const pageNavLinkClasses =
  'flex min-h-12 items-center rounded-control px-3 text-body-ui text-ink hover:bg-primary-tint aria-[current=page]:font-bold aria-[current=page]:underline aria-[current=page]:decoration-[3px] aria-[current=page]:underline-offset-8'

export function PageNavLink({ page }) {
  return (
    <NavLink to={page.path} end className={pageNavLinkClasses}>
      {page.label}
    </NavLink>
  )
}
