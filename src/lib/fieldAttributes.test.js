import { describe, expect, it } from 'vitest'
import { fieldAttributes } from '@/lib/fieldAttributes'

describe('fieldAttributes', () => {
  it('adds no description or invalid state to a plain field', () => {
    const { controlAttributes } = fieldAttributes({ id: 'name' })

    expect(controlAttributes).toEqual({
      id: 'name',
      'aria-describedby': undefined,
      'aria-invalid': undefined,
    })
  })

  it('describes the control with its own description, hint and error', () => {
    const { controlAttributes } = fieldAttributes({
      id: 'name',
      hint: 'Como no cartão de cidadão',
      error: 'Indique o seu nome',
      describedBy: 'legal-note',
    })

    expect(controlAttributes['aria-describedby']).toBe(
      'legal-note name-hint name-error',
    )
    expect(controlAttributes['aria-invalid']).toBe(true)
  })
})
