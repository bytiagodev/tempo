import { z } from 'zod'

const MINIMUM_NAME_LENGTH = 2
const MAXIMUM_NAME_LENGTH = 120
const LETTER_PATTERN = /\p{L}/u
const SEPARATOR_PATTERN = /[\s.-]/g
const PORTUGUESE_PREFIX_PATTERN = /^(\+351|00351)/
const MOBILE_NUMBER_PATTERN = /^9[1236][0-9]{7}$/
const SPACE_PATTERN = /\s/g
const NIF_PATTERN = /^[0-9]{9}$/
const NIF_WEIGHTS = [9, 8, 7, 6, 5, 4, 3, 2]
const NIF_MODULUS = 11

const collapseSpaces = (text) => text.trim().replace(/\s+/g, ' ')

const rejectWith = (context, input, message) => {
  context.addIssue({ code: 'custom', message, input })
  return z.NEVER
}

const nifCheckDigit = (nif) => {
  const weightedSum = NIF_WEIGHTS.reduce(
    (total, weight, index) => total + weight * Number(nif[index]),
    0,
  )
  const remainder = weightedSum % NIF_MODULUS
  return remainder < 2 ? 0 : NIF_MODULUS - remainder
}

const hasValidNifCheckDigit = (nif) => Number(nif[8]) === nifCheckDigit(nif)

export const fullNameSchema = z
  .string({ error: 'Escreva o nome.' })
  .transform((text, context) => {
    const fullName = collapseSpaces(text)
    if (fullName.length === 0) {
      return rejectWith(context, text, 'Escreva o nome.')
    }
    if (
      fullName.length < MINIMUM_NAME_LENGTH ||
      !LETTER_PATTERN.test(fullName)
    ) {
      return rejectWith(context, text, 'Escreva o nome completo.')
    }
    if (fullName.length > MAXIMUM_NAME_LENGTH) {
      return rejectWith(context, text, 'O nome é demasiado longo.')
    }
    return fullName
  })

export const mobilePhoneSchema = z
  .string({ error: 'Escreva o telemóvel.' })
  .transform((text, context) => {
    const mobileNumber = text
      .replace(SEPARATOR_PATTERN, '')
      .replace(PORTUGUESE_PREFIX_PATTERN, '')
    if (mobileNumber.length === 0) {
      return rejectWith(context, text, 'Escreva o telemóvel.')
    }
    if (!MOBILE_NUMBER_PATTERN.test(mobileNumber)) {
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
    if (!z.email().safeParse(email).success) {
      return rejectWith(context, text, 'Escreva um email válido.')
    }
    return email
  })

export const optionalNifSchema = z
  .string({ error: 'Este NIF não é válido.' })
  .transform((text, context) => {
    const nif = text.replace(SPACE_PATTERN, '')
    if (nif === '') {
      return null
    }
    if (!NIF_PATTERN.test(nif) || !hasValidNifCheckDigit(nif)) {
      return rejectWith(context, text, 'Este NIF não é válido.')
    }
    return nif
  })

export const bookingDetailsSchema = z.object({
  fullName: fullNameSchema,
  phone: mobilePhoneSchema,
})
