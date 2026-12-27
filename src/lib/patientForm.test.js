import { describe, expect, it } from 'vitest'
import { mergeAfterChange, savedText, toFieldTexts } from '@/lib/patientForm'

const base = {
  fullName: 'Maria Silva',
  phone: '912345678',
  email: null,
  nif: '123456789',
  internalNote: 'De manhã.',
}
const typedAsOpened = toFieldTexts(base)

describe('toFieldTexts', () => {
  it('writes the mobile in groups and nothing for what is missing', () => {
    expect(typedAsOpened).toEqual({
      fullName: 'Maria Silva',
      phone: '912 345 678',
      email: '',
      nif: '123456789',
      internalNote: 'De manhã.',
    })
  })

  it('is empty for a new patient', () => {
    expect(Object.values(toFieldTexts()).join('')).toBe('')
  })
})

describe('mergeAfterChange', () => {
  it('takes the other change where nothing was typed, and says what was there', () => {
    const { texts, changes } = mergeAfterChange({
      base,
      current: { ...base, phone: '936000111', email: 'maria@example.com' },
      typed: typedAsOpened,
    })

    expect(texts.phone).toBe('936 000 111')
    expect(texts.email).toBe('maria@example.com')
    expect(changes).toEqual({
      phone: { kind: 'updated', previous: '912 345 678' },
      email: { kind: 'updated', previous: '' },
    })
  })

  it('keeps what was typed where both changed, and says what is there now', () => {
    const { texts, changes } = mergeAfterChange({
      base,
      current: { ...base, fullName: 'Maria Costa' },
      typed: { ...typedAsOpened, fullName: 'Maria Reis' },
    })

    expect(texts.fullName).toBe('Maria Reis')
    expect(changes).toEqual({
      fullName: { kind: 'differs', current: 'Maria Costa' },
    })
  })

  it('says nothing where only this person changed something', () => {
    const typed = { ...typedAsOpened, internalNote: 'À tarde.' }
    const { texts, changes } = mergeAfterChange({ base, current: base, typed })

    expect(texts).toEqual(typed)
    expect(changes).toEqual({})
  })

  it('says nothing when both wrote the same thing in another form', () => {
    const { changes } = mergeAfterChange({
      base,
      current: { ...base, phone: '936000111' },
      typed: { ...typedAsOpened, phone: '+351 936 000 111' },
    })

    expect(changes).toEqual({})
  })

  it('marks every difference when there is nothing to compare with', () => {
    const { texts, changes } = mergeAfterChange({
      current: base,
      typed: { ...typedAsOpened, email: 'outra@example.com' },
    })

    expect(texts.email).toBe('outra@example.com')
    expect(changes).toEqual({ email: { kind: 'differs', current: '' } })
  })
})

describe('savedText', () => {
  it('names what happened', () => {
    expect(savedText('created')).toBe('Paciente criado.')
    expect(savedText('updated')).toBe('Alterações guardadas.')
  })
})
