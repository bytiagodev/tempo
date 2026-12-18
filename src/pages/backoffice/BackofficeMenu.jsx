import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { useMobileMenu } from '@/hooks/useMobileMenu'
import { BackofficeAccount } from '@/pages/backoffice/BackofficeAccount'
import { BackofficeNav } from '@/pages/backoffice/BackofficeNav'

const sidebarQuery = '(min-width: 64rem)'

export function BackofficeMenu({ staff, entries }) {
  const { isOpen, openMenu, closeMenu } = useMobileMenu(sidebarQuery)

  return (
    <>
      <Button
        variant="secondary"
        density="compact"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={openMenu}
      >
        Menu
      </Button>
      <Dialog open={isOpen} onClose={closeMenu} title="Menu" placement="sheet">
        <div className="flex flex-col gap-6">
          <BackofficeAccount staff={staff} />
          <BackofficeNav entries={entries} label="Menu" />
        </div>
      </Dialog>
    </>
  )
}
