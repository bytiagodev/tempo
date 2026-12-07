import { Outlet } from 'react-router'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { SkipLink } from '@/components/SkipLink'

const mainContentId = 'conteudo'

export function PublicLayout() {
  return (
    <>
      <SkipLink targetId={mainContentId} />
      <SiteHeader />
      <main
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
