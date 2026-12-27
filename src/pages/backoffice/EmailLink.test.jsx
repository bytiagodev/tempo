import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmailLink } from '@/pages/backoffice/EmailLink'

const email = 'mariana.exemplo@example.com'

describe('EmailLink', () => {
  it('keeps the whole email as its text, name and address', () => {
    render(<EmailLink email={email} />)

    const link = screen.getByRole('link', { name: email })
    expect(link.textContent).toBe(email)
    expect(link).toHaveAttribute('href', `mailto:${email}`)
  })

  it('offers to break the line before the @', () => {
    render(<EmailLink email={email} />)

    const breakPoint = screen.getByRole('link').querySelector('wbr')

    expect(breakPoint.previousSibling.textContent).toBe('mariana.exemplo')
    expect(breakPoint.nextSibling.textContent).toBe('@example.com')
  })

  it('shows a text without an @ as it is', () => {
    render(<EmailLink email="sem arroba" />)

    expect(screen.getByRole('link').textContent).toBe('sem arroba')
  })
})
