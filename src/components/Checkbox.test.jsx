import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Checkbox } from '@/components/Checkbox'

describe('Checkbox', () => {
  it('toggles when its label is clicked', async () => {
    render(<Checkbox label="Aceito o contacto" />)
    const checkbox = screen.getByRole('checkbox', { name: 'Aceito o contacto' })

    await userEvent.click(screen.getByText('Aceito o contacto'))
    expect(checkbox).toBeChecked()

    await userEvent.click(screen.getByText('Aceito o contacto'))
    expect(checkbox).not.toBeChecked()
  })

  it('toggles with Space once focused', async () => {
    render(<Checkbox label="Aceito o contacto" />)
    const checkbox = screen.getByRole('checkbox')

    await userEvent.tab()
    expect(checkbox).toHaveFocus()
    await userEvent.keyboard(' ')

    expect(checkbox).toBeChecked()
  })

  it('describes itself with its error and is marked invalid', () => {
    render(<Checkbox label="Aceito o contacto" error="Tem de aceitar" />)

    const checkbox = screen.getByRole('checkbox', { name: 'Aceito o contacto' })
    expect(checkbox).toHaveAttribute('aria-invalid', 'true')
    expect(checkbox).toHaveAccessibleDescription('Tem de aceitar')
  })
})
