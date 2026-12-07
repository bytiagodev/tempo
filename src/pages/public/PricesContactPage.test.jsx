import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { PricesContactPage } from '@/pages/public/PricesContactPage'

function renderPage() {
  render(<PricesContactPage />, { wrapper: MemoryRouter })
}

describe('PricesContactPage', () => {
  it('shows every price openly, with what the pack saves', () => {
    renderPage()

    const [assessment, session, pack] = within(
      screen.getByRole('list'),
    ).getAllByRole('listitem')

    expect(assessment).toHaveTextContent(/Avaliação inicial.*45\s€.*60 min/)
    expect(session).toHaveTextContent(/Sessão de fisioterapia.*35\s€.*45 min/)
    expect(pack).toHaveTextContent(/320\s€.*10 sessões de 45 min/)
    expect(pack).toHaveTextContent(/32\s€ por sessão: menos 30\s€/)
  })

  it('lets the reader book or call', () => {
    renderPage()

    expect(
      screen.getAllByRole('link', { name: 'Marcar consulta' })[0],
    ).toHaveAttribute('href', '/marcar')
    expect(
      screen.getAllByRole('link', { name: '000 000 000' })[0],
    ).toHaveAttribute('href', 'tel:000000000')
  })
})
