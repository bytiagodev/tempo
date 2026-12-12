import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from '@/components/Button'

describe('Button', () => {
  it('does not submit forms unless asked to', () => {
    render(<Button>Marcar</Button>)

    expect(screen.getByRole('button', { name: 'Marcar' })).toHaveAttribute(
      'type',
      'button',
    )
  })

  it('cannot be clicked when disabled', async () => {
    const handleClick = vi.fn()
    render(
      <Button disabled onClick={handleClick}>
        Marcar
      </Button>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Marcar' }))

    expect(screen.getByRole('button', { name: 'Marcar' })).toBeDisabled()
    expect(handleClick).not.toHaveBeenCalled()
  })

  it('shows a busy state while loading, keeping the focus', async () => {
    const handleClick = vi.fn()
    const handleSubmit = vi.fn((event) => event.preventDefault())
    render(
      <form onSubmit={handleSubmit}>
        <Button type="submit" loading onClick={handleClick}>
          Marcar
        </Button>
      </form>,
    )

    const button = screen.getByRole('button', { name: 'A enviar' })
    button.focus()
    await userEvent.click(button)

    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(handleClick).not.toHaveBeenCalled()
    expect(handleSubmit).not.toHaveBeenCalled()
  })
})
