import { Link } from 'react-router'
import { patientListAddress } from '@/lib/patientList'
import { agendaChoiceClasses } from '@/pages/backoffice/agenda/agendaChoiceClasses'

function PageLink({ address, onFollow, children }) {
  return (
    <Link
      to={address}
      preventScrollReset
      onClick={onFollow}
      className={agendaChoiceClasses}
    >
      {children}
    </Link>
  )
}

export function PageLinks({ address, pageCount, onFollow }) {
  const { page } = address

  return (
    <nav
      aria-label="Páginas"
      className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:flex sm:justify-start"
    >
      <span className="justify-self-start">
        {page > 1 && (
          <PageLink
            address={patientListAddress({ ...address, page: page - 1 })}
            onFollow={onFollow}
          >
            Anterior
          </PageLink>
        )}
      </span>
      <span className="text-small tabular-nums">
        Página {page} de {pageCount}
      </span>
      <span className="justify-self-end">
        {page < pageCount && (
          <PageLink
            address={patientListAddress({ ...address, page: page + 1 })}
            onFollow={onFollow}
          >
            Seguinte
          </PageLink>
        )}
      </span>
    </nav>
  )
}
