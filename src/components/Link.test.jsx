import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { Link } from '@/components/Link'

describe('Link', () => {
  it('points to an application route', () => {
    render(<Link to="/marcar">Marcar</Link>, { wrapper: MemoryRouter })

    expect(screen.getByRole('link', { name: 'Marcar' })).toHaveAttribute(
      'href',
      '/marcar',
    )
  })

  it('keeps an outside address as it is, without a router', () => {
    render(<Link href="tel:+351210000000">Telefonar</Link>)

    expect(screen.getByRole('link', { name: 'Telefonar' })).toHaveAttribute(
      'href',
      'tel:+351210000000',
    )
  })
})
