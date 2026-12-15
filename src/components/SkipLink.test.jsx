import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SkipLink } from '@/components/SkipLink'

function renderSkipLink() {
  render(
    <>
      <SkipLink targetId="conteudo" />
      <main id="conteudo" tabIndex={-1}>
        Conteúdo
      </main>
    </>,
  )
}

describe('SkipLink', () => {
  it('moves focus to the main content', async () => {
    renderSkipLink()

    await userEvent.click(
      screen.getByRole('link', { name: 'Saltar para o conteúdo' }),
    )

    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('adds nothing to the address, so no history entry is created', async () => {
    window.location.hash = ''
    renderSkipLink()

    await userEvent.click(
      screen.getByRole('link', { name: 'Saltar para o conteúdo' }),
    )

    expect(window.location.hash).toBe('')
  })
})
