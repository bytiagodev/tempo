import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { TeamSection } from '@/pages/public/clinic/TeamSection'

vi.mock('@/lib/team', () => ({
  team: [
    {
      name: 'Membro de teste',
      role: 'Fisioterapeuta',
      background: 'Experiência.',
      licence: { number: '12345', registerUrl: 'https://example.com/registo' },
    },
  ],
}))

describe('TeamSection', () => {
  it('shows the licence number and the register of a member who has one', () => {
    render(<TeamSection />, { wrapper: MemoryRouter })

    expect(screen.getByText('12345')).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Consultar o registo da Ordem' }),
    ).toHaveAttribute('href', 'https://example.com/registo')
  })
})
