import { describe, expect, it } from 'vitest'
import { emailHref, formatMobilePhone, phoneHref } from '@/lib/contactLinks'

describe('contact links', () => {
  it('writes the phone in groups of three and calls it with the country code', () => {
    expect(formatMobilePhone('910000001')).toBe('910 000 001')
    expect(phoneHref('910000001')).toBe('tel:+351910000001')
  })

  it('writes to the address and nothing else, whatever was typed in it', () => {
    expect(emailHref('ana@example.com')).toBe('mailto:ana@example.com')
    expect(emailHref('ana@example.com?bcc=x@example.com')).toBe(
      'mailto:ana@example.com%3Fbcc%3Dx@example.com',
    )
  })
})
