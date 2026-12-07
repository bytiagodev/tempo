import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { HomePage } from '@/pages/public/HomePage'

describe('HomePage', () => {
  it('sends each audience to its own page', () => {
    render(<HomePage />, { wrapper: MemoryRouter })

    expect(
      screen.getByRole('link', { name: 'Voltar ao treino' }),
    ).toHaveAttribute('href', '/lesoes-desportivas')
    expect(
      screen.getByRole('link', { name: 'Viver com menos dor' }),
    ).toHaveAttribute('href', '/dor-cronica')
  })

  it('offers booking first', () => {
    render(<HomePage />, { wrapper: MemoryRouter })

    const [firstLink] = screen.getAllByRole('link')

    expect(firstLink).toHaveTextContent('Marcar consulta')
    expect(firstLink).toHaveAttribute('href', '/marcar')
  })
})
