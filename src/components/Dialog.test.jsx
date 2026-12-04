import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Dialog } from '@/components/Dialog'

function DialogWithOpener({ onClose }) {
  const [open, setOpen] = useState(false)

  function handleClose() {
    onClose()
    setOpen(false)
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Cancelar consulta
      </button>
      <Dialog open={open} onClose={handleClose} title="Confirmar cancelamento">
        A consulta deixa de estar marcada.
      </Dialog>
    </>
  )
}

async function openDialog() {
  const handleClose = vi.fn()
  render(<DialogWithOpener onClose={handleClose} />)
  await userEvent.click(
    screen.getByRole('button', { name: 'Cancelar consulta' }),
  )
  const dialog = screen.getByRole('dialog', { name: 'Confirmar cancelamento' })
  return { dialog, handleClose }
}

describe('Dialog', () => {
  it('stays closed until asked to open', () => {
    render(<DialogWithOpener onClose={vi.fn()} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens, named by its title', async () => {
    const { dialog } = await openDialog()

    expect(dialog).toHaveTextContent('A consulta deixa de estar marcada.')
  })

  it('closes from the close button', async () => {
    const { handleClose } = await openDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    expect(handleClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes on Escape', async () => {
    const { dialog, handleClose } = await openDialog()

    fireEvent(dialog, new Event('cancel', { cancelable: true }))

    expect(handleClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
