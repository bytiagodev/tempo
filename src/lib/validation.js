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
    if (fullName.length < minimumNameLength || !letterPattern.test(fullName)) {
      return rejectWith(context, text, 'Escreva o nome completo.')
    }
    if (fullName.length > maximumNameLength) {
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
    if (!z.email().safeParse(email).success) {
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
    if (!nifPattern.test(nif) || !hasValidNifCheckDigit(nif)) {
      return rejectWith(context, text, 'Este NIF não é válido.')
    }

    return nif
  })

export const bookingDetailsSchema = z.object({
  fullName: fullNameSchema,
  phone: mobilePhoneSchema,
})

export const newPatientSchema = bookingDetailsSchema.extend({
  email: optionalEmailSchema,
})

export const bookingFormSchema = bookingDetailsSchema.extend({
  honeypot: z.string(),
})
