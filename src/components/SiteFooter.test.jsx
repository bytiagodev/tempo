import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { SiteFooter } from '@/components/SiteFooter'

describe('SiteFooter', () => {
  it('shows the address and the opening hours', () => {
    render(<SiteFooter />, { wrapper: MemoryRouter })

    expect(
      screen.getByText('Carvalhos, Pedroso, Vila Nova de Gaia'),
    ).toBeInTheDocument()
    expect(screen.getByText('9:00–13:00 e 14:30–19:30')).toBeInTheDocument()
    expect(screen.getByText('Encerrado')).toBeInTheDocument()
  })

  it('lets a phone call the practice', () => {
    render(<SiteFooter />, { wrapper: MemoryRouter })

    expect(screen.getByRole('link', { name: '000 000 000' })).toHaveAttribute(
      'href',
      'tel:000000000',
    )
  })

  it('credits each photograph, as their licence requires', () => {
    render(<SiteFooter />, { wrapper: MemoryRouter })

    const credits = screen.getAllByRole('link', { name: /^fotografia da/ })

    expect(credits.map((credit) => credit.getAttribute('href'))).toEqual([
      expect.stringContaining('_17613558.htm'),
      expect.stringContaining('_17613536.htm'),
    ])
  })

  it('links to the electronic complaints book', () => {
    render(<SiteFooter />, { wrapper: MemoryRouter })

    expect(
      screen.getByRole('link', { name: 'Livro de Reclamações Eletrónico' }),
    ).toHaveAttribute('href', 'https://www.livroreclamacoes.pt/Inicio/')
  })
})
