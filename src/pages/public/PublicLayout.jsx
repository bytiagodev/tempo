import { useRef } from 'react'
import { Outlet } from 'react-router'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { SkipLink } from '@/components/SkipLink'
import { useFocusOnPageChange } from '@/hooks/useFocusOnPageChange'

const mainContentId = 'conteudo'

export function PublicLayout() {
  const mainRef = useRef(null)
  useFocusOnPageChange(mainRef)

  return (
    <>
      <SkipLink targetId={mainContentId} />
      <SiteHeader />
      <main
        ref={mainRef}
        id={mainContentId}
        tabIndex={-1}
        className="min-h-[60dvh] focus-visible:-outline-offset-3"
      >
        <Outlet />
      </main>
      <SiteFooter />
    </>
  )
}
