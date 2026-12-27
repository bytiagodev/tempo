import { z } from 'zod'

const minimumNameLength = 2
const maximumNameLength = 120
const letterPattern = /\p{L}/u
const separatorPattern = /[\s.-]/g
const spacePattern = /\s/g
const portuguesePrefixPattern = /^(\+351|00351)/
const mobileNumberPattern = /^9[1236][0-9]{7}$/
const nifPattern = /^[0-9]{9}$/
const nifWeights = [9, 8, 7, 6, 5, 4, 3, 2]
const nifModulus = 11
const placeholderNif = '000000000'
const maximumEmailLength = 254
export const maximumNoteLength = 200

function countCharacters(text) {
  return [...text].length
}

function collapseSpaces(text) {
  return text.trim().replace(/\s+/g, ' ')
}

function rejectWith(context, input, message) {
  context.addIssue({ code: 'custom', message, input })

  return z.NEVER
}

function nifCheckDigit(nif) {
  const weightedSum = nifWeights.reduce(
    (total, weight, index) => total + weight * Number(nif[index]),
    0,
  )
  const remainder = weightedSum % nifModulus

  return remainder < 2 ? 0 : nifModulus - remainder
}

function hasValidNifCheckDigit(nif) {
  return Number(nif[8]) === nifCheckDigit(nif)
}

export const fullNameSchema = z
  .string({ error: 'Escreva o nome.' })
  .transform((text, context) => {
    const fullName = collapseSpaces(text)
    if (fullName.length === 0) {
      return rejectWith(context, text, 'Escreva o nome.')
    }
    if (
      countCharacters(fullName) < minimumNameLength ||
      !letterPattern.test(fullName)
    ) {
      return rejectWith(context, text, 'Escreva o nome completo.')
    }
    if (countCharacters(fullName) > maximumNameLength) {
      return rejectWith(context, text, 'O nome é demasiado longo.')
    }

    return fullName
  })

export const mobilePhoneSchema = z
  .string({ error: 'Escreva o telemóvel.' })
  .transform((text, context) => {
    const mobileNumber = text
      .replace(separatorPattern, '')
      .replace(portuguesePrefixPattern, '')
    if (mobileNumber.length === 0) {
      return rejectWith(context, text, 'Escreva o telemóvel.')
    }
    if (!mobileNumberPattern.test(mobileNumber)) {
      return rejectWith(
        context,
        text,
        'Escreva um telemóvel português, com 9 algarismos.',
      )
    }

    return mobileNumber
  })

export const optionalEmailSchema = z
  .string({ error: 'Escreva um email válido.' })
  .transform((text, context) => {
    const email = text.trim()
    if (email === '') {
      return null
    }
    if (
      email.length > maximumEmailLength ||
      !z.email().safeParse(email).success
    ) {
      return rejectWith(context, text, 'Escreva um email válido.')
    }

    return email
  })

export const optionalNifSchema = z
  .string({ error: 'Este NIF não é válido.' })
  .transform((text, context) => {
    const nif = text.replace(spacePattern, '')
    if (nif === '') {
      return null
    }
    if (
      !nifPattern.test(nif) ||
      nif === placeholderNif ||
      !hasValidNifCheckDigit(nif)
    ) {
      return rejectWith(context, text, 'Este NIF não é válido.')
    }

    return nif
  })

export const internalNoteSchema = z
  .string({ error: 'A nota pode ter até 200 caracteres.' })
  .transform((text, context) => {
    const note = text.replace(/\r\n?/g, '\n').trim()
    if (note === '') {
      return null
    }
    if (countCharacters(note) > maximumNoteLength) {
      return rejectWith(context, text, 'A nota pode ter até 200 caracteres.')
    }

    return note
  })

export const bookingDetailsSchema = z.object({
  fullName: fullNameSchema,
  phone: mobilePhoneSchema,
})

export const newPatientSchema = bookingDetailsSchema.extend({
  email: optionalEmailSchema,
})

export const patientFormSchema = newPatientSchema.extend({
  nif: optionalNifSchema,
  internalNote: internalNoteSchema,
})

export const bookingFormSchema = bookingDetailsSchema.extend({
  honeypot: z.string(),
})
