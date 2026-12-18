import { NavLink } from 'react-router'
import { backofficePath } from '@/lib/returnAddress'

const entryClasses =
  'flex min-h-11 items-center border-l-4 focus-visible:-outline-offset-4 border-transparent px-3 text-body-ui font-medium not-aria-[current=page]:hover:bg-background-alt aria-[current=page]:field-accent aria-[current=page]:border-ink aria-[current=page]:font-bold'

export function BackofficeNav({ entries, label }) {
  if (entries.length === 0) return null

  return (
    <nav aria-label={label} className="-mx-4">
      <ul>
        {entries.map((entry) => (
          <li key={entry.page}>
            <NavLink
              to={entry.path}
              end={entry.path === backofficePath}
              className={entryClasses}
            >
              {entry.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
