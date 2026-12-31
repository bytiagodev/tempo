import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ChronicPainPage } from '@/pages/public/ChronicPainPage'

describe('ChronicPainPage', () => {
  it('offers online booking first and links to prices and contacts', () => {
    render(<ChronicPainPage />, { wrapper: MemoryRouter })

    const links = screen.getAllByRole('link')
    const firstPair = links.slice(0, 2)
    const lastPair = links.slice(-2)

    for (const [booking, contacts] of [firstPair, lastPair]) {
      expect(booking).toHaveAccessibleName('Marcar consulta')
      expect(booking).toHaveAttribute('href', '/marcar')
      expect(contacts).toHaveAccessibleName('Preços e contactos')
      expect(contacts).toHaveAttribute('href', '/precos-e-contactos')
    }
  })

  it('says the family can choose who already treats their parent', () => {
    render(<ChronicPainPage />, { wrapper: MemoryRouter })

    expect(
      screen.getByRole('heading', { name: 'Pode ser sempre a mesma pessoa' }),
    ).toBeVisible()
    expect(
      screen.getByText(
        'Ao marcar, escolha quem já acompanha a sua mãe ou o seu pai.',
      ),
    ).toBeVisible()
    expect(document.body).not.toHaveTextContent('Joana')
  })
})
