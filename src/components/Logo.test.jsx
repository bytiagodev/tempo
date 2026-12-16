import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Logo } from '@/components/Logo'
import { practice } from '@/lib/practice'

describe('Logo', () => {
  it('names the practice in full when it is a link', () => {
    render(
      <a href="/">
        <Logo />
      </a>,
    )

    expect(
      screen.getByRole('link', { name: practice.name }),
    ).toBeInTheDocument()
  })
})
