import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ChronicPainPage } from '@/pages/public/ChronicPainPage'

describe('ChronicPainPage', () => {
  it('invites to call before booking, first and again at the end', () => {
    render(<ChronicPainPage />, { wrapper: MemoryRouter })

    const links = screen.getAllByRole('link')
    const firstPair = links.slice(0, 2)
    const lastPair = links.slice(-2)

    for (const [call, booking] of [firstPair, lastPair]) {
      expect(call).toHaveAccessibleName('Ligar para a clínica')
      expect(call).toHaveAttribute('href', 'tel:000000000')
      expect(booking).toHaveAttribute('href', '/marcar')
    }
  })
})
