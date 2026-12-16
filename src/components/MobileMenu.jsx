import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { PageNavLink } from '@/components/PageNavLink'
import { useMobileMenu } from '@/hooks/useMobileMenu'
import { homePage, mainPages } from '@/lib/publicPages'

const fullNavigationQuery = '(min-width: 64rem)'

export function MobileMenu() {
  const { isOpen, openMenu, closeMenu } = useMobileMenu(fullNavigationQuery)

  return (
    <div className="lg:hidden">
      <Button
        variant="secondary"
        density="compact"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={openMenu}
      >
        Menu
      </Button>
      <Dialog
        open={isOpen}
        onClose={closeMenu}
        title="Menu"
        placement="fullScreen"
      >
        <nav aria-label="Menu">
          <ul className="flex flex-col gap-1">
            {[homePage, ...mainPages].map((page) => (
              <li key={page.path}>
                <PageNavLink page={page} size="menu" />
              </li>
            ))}
          </ul>
        </nav>
      </Dialog>
    </div>
  )
}
