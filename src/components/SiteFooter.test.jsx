import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { SiteFooter } from '@/components/SiteFooter'
import { OpeningHoursContext } from '@/hooks/useOpeningHours'
import { demoHours } from '@/lib/openingHours.fixture'

describe('SiteFooter', () => {
  it('shows the address and the opening hours', () => {
    render(
      <OpeningHoursContext value={{ status: 'ready', groups: demoHours }}>
        <SiteFooter />
      </OpeningHoursContext>,
      { wrapper: MemoryRouter },
    )

    expect(
      screen.getByText('Carvalhos, Pedroso, Vila Nova de Gaia'),
    ).toBeInTheDocument()
    expect(screen.getByText('09:00–13:00 e 14:30–19:30')).toBeInTheDocument()
    expect(screen.getByText('Encerrado')).toBeInTheDocument()
  })

  it('lets a phone call the practice', () => {
    render(<SiteFooter />, { wrapper: MemoryRouter })

    expect(screen.getByRole('link', { name: '000 000 000' })).toHaveAttribute(
      'href',
      'tel:000000000',
    )
  })

  it('says the photographs show models', () => {
    render(<SiteFooter />, { wrapper: MemoryRouter })

    expect(
      screen.getByText(/^Fotografias ilustrativas, com modelos\./),
    ).toBeInTheDocument()
  })

  it('credits no photograph, since none of them requires it', () => {
    render(<SiteFooter />, { wrapper: MemoryRouter })

    const credits = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
      .filter((address) => address.includes('magnific.com'))

    expect(credits).toEqual([])
  })

  it('links to the electronic complaints book', () => {
    render(<SiteFooter />, { wrapper: MemoryRouter })

    expect(
      screen.getByRole('link', { name: 'Livro de Reclamações Eletrónico' }),
    ).toHaveAttribute('href', 'https://www.livroreclamacoes.pt/Inicio/')
  })
})
