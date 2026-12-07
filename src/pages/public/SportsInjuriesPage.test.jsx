import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { SportsInjuriesPage } from '@/pages/public/SportsInjuriesPage'

describe('SportsInjuriesPage', () => {
  it('offers booking first and again at the end', () => {
    render(<SportsInjuriesPage />, { wrapper: MemoryRouter })

    const links = screen.getAllByRole('link')
    const bookingLinks = screen.getAllByRole('link', {
      name: 'Marcar consulta',
    })

    expect(links[0]).toBe(bookingLinks[0])
    expect(bookingLinks).toHaveLength(2)
    expect(bookingLinks[1]).toHaveAttribute('href', '/marcar')
    expect(links.at(-1)).toHaveAttribute('href', 'tel:000000000')
  })
})
