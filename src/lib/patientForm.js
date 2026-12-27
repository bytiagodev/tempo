import { formatMobilePhone } from '@/lib/contactLinks'
import { patientFormSchema } from '@/lib/validation'

export const patientFieldNames = [
  'fullName',
  'phone',
  'email',
  'nif',
  'internalNote',
]

export function toFieldTexts(details) {
  return {
    fullName: details?.fullName ?? '',
    phone: details ? formatMobilePhone(details.phone) : '',
    email: details?.email ?? '',
    nif: details?.nif ?? '',
    internalNote: details?.internalNote ?? '',
  }
}

function comparable(name, text) {
  const result = patientFormSchema.shape[name].safeParse(text)

  return result.success ? (result.data ?? '') : text.trim()
}

function mergeField(name, { base, current, typed }) {
  const typedText = typed[name]
  const keep = { text: typedText }

  if (base && current[name] === base[name]) return keep

  const currentText = toFieldTexts(current)[name]
  const typedValue = comparable(name, typedText)
  if (typedValue === comparable(name, currentText)) return keep

  const baseText = toFieldTexts(base)[name]
  if (base && typedValue === comparable(name, baseText)) {
    return {
      text: currentText,
      change: { kind: 'updated', previous: baseText },
    }
  }

  return { ...keep, change: { kind: 'differs', current: currentText } }
}

export function mergeAfterChange(versions) {
  const texts = {}
  const changes = {}

  for (const name of patientFieldNames) {
    const { text, change } = mergeField(name, versions)
    texts[name] = text
    if (change) changes[name] = change
  }

  return { texts, changes }
}

export function savedText(kind) {
  return kind === 'created' ? 'Paciente criado.' : 'Alterações guardadas.'
}
