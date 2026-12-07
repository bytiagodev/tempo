import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

function descriptionTags() {
  return document.head.querySelectorAll('meta[name="description"]')
}

describe('PageMetadata', () => {
  it('sets the document title', () => {
    render(<PageMetadata title={buildPageTitle('Dor crónica')} />)

    expect(document.title).toBe('Dor crónica · Tempo Fisioterapia')
  })

  it('adds exactly one description', () => {
    render(<PageMetadata title="Início" description="Uma descrição." />)

    expect(descriptionTags()).toHaveLength(1)
    expect(descriptionTags()[0]).toHaveAttribute('content', 'Uma descrição.')
  })

  it('replaces the description when the page changes', () => {
    const { rerender } = render(
      <PageMetadata title="Início" description="Primeira." />,
    )

    rerender(<PageMetadata title="A Joana" description="Segunda." />)

    expect(descriptionTags()).toHaveLength(1)
    expect(descriptionTags()[0]).toHaveAttribute('content', 'Segunda.')
  })

  it('adds no description when the page has none', () => {
    render(<PageMetadata title="Entrar" />)

    expect(descriptionTags()).toHaveLength(0)
  })

  it('removes its description when it unmounts', () => {
    const { unmount } = render(
      <PageMetadata title="Início" description="Uma descrição." />,
    )

    unmount()

    expect(descriptionTags()).toHaveLength(0)
  })
})
