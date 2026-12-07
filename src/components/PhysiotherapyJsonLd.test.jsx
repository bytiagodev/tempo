import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PhysiotherapyJsonLd } from '@/components/PhysiotherapyJsonLd'

describe('PhysiotherapyJsonLd', () => {
  it('renders a JSON-LD script that parses to the Physiotherapy data', () => {
    const { container } = render(<PhysiotherapyJsonLd />)
    const script = container.querySelector('script[type="application/ld+json"]')

    expect(JSON.parse(script.textContent)).toMatchObject({
      '@type': 'Physiotherapy',
      name: 'Tempo Fisioterapia',
    })
  })
})
