import { describe, expect, it } from 'vitest'
import {
  bookingDetailsSchema,
  fullNameSchema,
  internalNoteSchema,
  mobilePhoneSchema,
  patientFormSchema,
  newPatientSchema,
  optionalEmailSchema,
  optionalNifSchema,
} from '@/lib/validation'

const failureMessage = (schema, input) => {
  const result = schema.safeParse(input)
  return result.success ? null : result.error.issues[0].message
}

describe('fullNameSchema', () => {
  it('trims the name and collapses the spaces inside it', () => {
    expect(fullNameSchema.parse('  Ana   Lúcia  ')).toBe('Ana Lúcia')
  })

  it.each(['José Maria Gonçalves-Pinto', "Maria d'Ávila", 'Ana Lúcia Brás'])(
    'keeps accents, hyphens and apostrophes in %s',
    (name) => {
      expect(fullNameSchema.parse(name)).toBe(name)
    },
  )

  it.each(['', '   ', undefined])(
    'asks for the name when it is empty (%s)',
    (input) => {
      expect(failureMessage(fullNameSchema, input)).toBe('Escreva o nome.')
    },
  )

  it.each(['A', 'A  ', '1234', '--', "'  '"])(
    'asks for the full name when it is %j',
    (input) => {
      expect(failureMessage(fullNameSchema, input)).toBe(
        'Escreva o nome completo.',
      )
    },
  )

  it('accepts a name of exactly 120 characters', () => {
    const name = 'A'.repeat(120)
    expect(fullNameSchema.parse(name)).toBe(name)
  })

  it('refuses a name of 121 characters', () => {
    expect(failureMessage(fullNameSchema, 'A'.repeat(121))).toBe(
      'O nome é demasiado longo.',
    )
  })

  it('counts the length after the spaces are collapsed', () => {
    const name = `${'A'.repeat(59)}   ${'B'.repeat(60)}`
    expect(fullNameSchema.parse(name)).toBe(
      `${'A'.repeat(59)} ${'B'.repeat(60)}`,
    )
  })
})

describe('mobilePhoneSchema', () => {
  it.each([
    '912345678',
    '912 345 678',
    '912.345.678',
    '912-345-678',
    '+351 912 345 678',
    '+351-912-345-678',
    '00351912345678',
    ' 00351 912.345-678 ',
  ])('keeps only the nine digits of %j', (input) => {
    expect(mobilePhoneSchema.parse(input)).toBe('912345678')
  })

  it.each(['911234567', '921234567', '931234567', '961234567'])(
    'accepts %s, a second digit of 1, 2, 3 or 6',
    (input) => {
      expect(mobilePhoneSchema.parse(input)).toBe(input)
    },
  )

  it.each(['941234567', '951234567', '221234567', '811234567', '871234567'])(
    'refuses %s, a number outside the mobile ranges',
    (input) => {
      expect(failureMessage(mobilePhoneSchema, input)).toBe(
        'Escreva um telemóvel português, com 9 algarismos.',
      )
    },
  )

  it.each([
    '91234567',
    '9123456789',
    '91234567a',
    '912 345 67x',
    '+34 912345678',
  ])('refuses %j, which is not a nine-digit Portuguese mobile', (input) => {
    expect(failureMessage(mobilePhoneSchema, input)).toBe(
      'Escreva um telemóvel português, com 9 algarismos.',
    )
  })

  it.each(['', '   ', '+351', '...', undefined])(
    'asks for the phone when it is empty (%j)',
    (input) => {
      expect(failureMessage(mobilePhoneSchema, input)).toBe(
        'Escreva o telemóvel.',
      )
    },
  )
})

describe('optionalEmailSchema', () => {
  it.each(['', '   '])('turns %j into null', (input) => {
    expect(optionalEmailSchema.parse(input)).toBeNull()
  })

  it('trims a valid address', () => {
    expect(optionalEmailSchema.parse('  ana@example.com ')).toBe(
      'ana@example.com',
    )
  })

  it.each(['ana@', 'ana.example.com', 'ana@example', 'ana lucia@example.com'])(
    'refuses %s',
    (input) => {
      expect(failureMessage(optionalEmailSchema, input)).toBe(
        'Escreva um email válido.',
      )
    },
  )
})

describe('optionalNifSchema', () => {
  it.each(['', '   '])('turns %j into null', (input) => {
    expect(optionalNifSchema.parse(input)).toBeNull()
  })

  it('removes the spaces from a valid NIF', () => {
    expect(optionalNifSchema.parse('123 456 789')).toBe('123456789')
  })

  it('accepts a NIF whose check digit is 9', () => {
    expect(optionalNifSchema.parse('123456789')).toBe('123456789')
  })

  it('accepts a check digit of 0 when the remainder is 0', () => {
    expect(optionalNifSchema.parse('130000000')).toBe('130000000')
  })

  it('accepts a check digit of 0 when the remainder is 1', () => {
    expect(optionalNifSchema.parse('220000000')).toBe('220000000')
  })

  it.each(['123456780', '123456788', '130000001', '220000009'])(
    'refuses %s, a NIF with a wrong check digit',
    (input) => {
      expect(failureMessage(optionalNifSchema, input)).toBe(
        'Este NIF não é válido.',
      )
    },
  )

  it.each(['12345678', '1234567890', 'ABCDEFGHI'])(
    'refuses %s, which is not nine digits',
    (input) => {
      expect(failureMessage(optionalNifSchema, input)).toBe(
        'Este NIF não é válido.',
      )
    },
  )
})

describe('the limits shared with the database', () => {
  it.each(['000000000', '000 000 000', '000\u00a0000\u00a0000'])(
    'refuses %j as a NIF',
    (input) => {
      expect(failureMessage(optionalNifSchema, input)).toBe(
        'Este NIF não é válido.',
      )
    },
  )

  it('takes an email of 254 characters and no longer', () => {
    const longest = `ana@${'exemplo.'.repeat(31)}pt`

    expect(longest).toHaveLength(254)
    expect(failureMessage(optionalEmailSchema, longest)).toBeNull()
    expect(failureMessage(optionalEmailSchema, `a${longest}`)).toBe(
      'Escreva um email válido.',
    )
  })

  it('counts a name by its characters, as the database does', () => {
    expect(failureMessage(fullNameSchema, '\u{2000B}'.repeat(120))).toBeNull()
  })

  it('turns an empty note into null and trims the rest', () => {
    expect(internalNoteSchema.parse(' \n ')).toBeNull()
    expect(internalNoteSchema.parse(' Às terças.\r\nÀ tarde. ')).toBe(
      'Às terças.\nÀ tarde.',
    )
  })

  it('takes a note of 200 characters and no longer', () => {
    expect(failureMessage(internalNoteSchema, 'a'.repeat(200))).toBeNull()
    expect(failureMessage(internalNoteSchema, 'a'.repeat(201))).toBe(
      'A nota pode ter até 200 caracteres.',
    )
  })

  it('cleans a whole patient form', () => {
    expect(
      patientFormSchema.parse({
        fullName: ' Ana   Lúcia ',
        phone: '+351 912 345 678',
        email: '',
        nif: '123 456 789',
        internalNote: '',
      }),
    ).toEqual({
      fullName: 'Ana Lúcia',
      phone: '912345678',
      email: null,
      nif: '123456789',
      internalNote: null,
    })
  })
})

describe('bookingDetailsSchema', () => {
  it('cleans the name and the phone', () => {
    expect(
      bookingDetailsSchema.parse({
        fullName: ' Ana   Lúcia ',
        phone: '+351 912 345 678',
      }),
    ).toEqual({ fullName: 'Ana Lúcia', phone: '912345678' })
  })

  it('leaves out an email or a NIF sent with the details', () => {
    const parsed = bookingDetailsSchema.parse({
      fullName: 'Ana Lúcia',
      phone: '912345678',
      email: 'ana@example.com',
      nif: '123456789',
    })
    expect(parsed).toEqual({ fullName: 'Ana Lúcia', phone: '912345678' })
  })

  it('reports the first field that is wrong', () => {
    expect(
      failureMessage(bookingDetailsSchema, {
        fullName: '',
        phone: '912345678',
      }),
    ).toBe('Escreva o nome.')
    expect(
      failureMessage(bookingDetailsSchema, { fullName: 'Ana', phone: '' }),
    ).toBe('Escreva o telemóvel.')
  })
})

describe('newPatientSchema', () => {
  const details = { fullName: ' Ana   Lúcia ', phone: '+351 912 345 678' }

  it('cleans the name and the phone and takes an email', () => {
    expect(
      newPatientSchema.parse({ ...details, email: 'ana@example.com' }),
    ).toEqual({
      fullName: 'Ana Lúcia',
      phone: '912345678',
      email: 'ana@example.com',
    })
  })

  it('accepts no email but not a wrong one', () => {
    expect(newPatientSchema.safeParse({ ...details, email: '' }).success).toBe(
      true,
    )
    expect(
      newPatientSchema.safeParse({ ...details, email: 'ana@' }).success,
    ).toBe(false)
  })
})
