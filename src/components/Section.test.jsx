import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Section } from '@/components/Section'

describe('Section', () => {
  it('is named by its heading', () => {
    render(<Section heading="Preços">Consulta</Section>)

    expect(screen.getByRole('region', { name: 'Preços' })).toHaveTextContent(
      'Consulta',
    )
    expect(
      screen.getByRole('heading', { level: 2, name: 'Preços' }),
    ).toBeInTheDocument()
  })

  it('is not a named region without a heading', () => {
    render(<Section>Consulta</Section>)

    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })
})
