import { useRef } from 'react'
import { SkipLink } from '@/components/SkipLink'
import { useFocusOnPageChange } from '@/hooks/useFocusOnPageChange'
import { useRevalidateOnPageRestore } from '@/hooks/useRevalidateOnPageRestore'
import { menuEntriesForRole } from '@/lib/backofficeMenu'
import { BackofficeSidebar } from '@/pages/backoffice/BackofficeSidebar'
import { BackofficeTopBar } from '@/pages/backoffice/BackofficeTopBar'

const mainContentId = 'conteudo-gestao'

export function BackofficeFrame({ staff, children }) {
  const mainRef = useRef(null)
  useFocusOnPageChange(mainRef)
  useRevalidateOnPageRestore()
  const entries = staff ? menuEntriesForRole(staff.role) : []

  return (
    <div className="lg:grid lg:min-h-[calc(100dvh-1.75rem)] lg:grid-cols-[15rem_minmax(0,1fr)]">
      <SkipLink targetId={mainContentId} />
      <BackofficeTopBar staff={staff} entries={entries} />
      <BackofficeSidebar staff={staff} entries={entries} />
      <main
        ref={mainRef}
        id={mainContentId}
        tabIndex={-1}
        className="min-w-0 px-gutter py-6 focus-visible:-outline-offset-3 lg:py-8"
      >
        {children}
      </main>
    </div>
  )
}
