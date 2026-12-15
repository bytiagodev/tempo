import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'

function descriptionTags() {
  return document.head.querySelectorAll('meta[name="description"]')
}

function addressTags(selector) {
  return document.head.querySelectorAll(selector)
}

describe('PageMetadata', () => {
  it('sets the document title', () => {
    render(<PageMetadata title={buildPageTitle('Dor crónica')} />)

    expect(document.title).toBe('Dor crónica | Tempo Fisioterapia')
  })

  it('writes the canonical and Open Graph address from the path', () => {
    render(<PageMetadata title="Início" path="/dor-cronica" />)

    expect(addressTags('link[rel="canonical"]')).toHaveLength(1)
    expect(addressTags('link[rel="canonical"]')[0]).toHaveAttribute(
      'href',
      'https://tempo.bytiago.com/dor-cronica',
    )
    expect(addressTags('meta[property="og:url"]')).toHaveLength(1)
    expect(addressTags('meta[property="og:url"]')[0]).toHaveAttribute(
      'content',
      'https://tempo.bytiago.com/dor-cronica',
    )
  })

  it('writes the home address without a path after the slash', () => {
    render(<PageMetadata title="Início" path="/" />)

    expect(addressTags('link[rel="canonical"]')[0]).toHaveAttribute(
      'href',
      'https://tempo.bytiago.com/',
    )
  })

  it('writes no address when the page has no path', () => {
    render(<PageMetadata title="Página não encontrada" />)

    expect(addressTags('link[rel="canonical"]')).toHaveLength(0)
    expect(addressTags('meta[property="og:url"]')).toHaveLength(0)
  })

  it('replaces the address when the page changes', () => {
    const { rerender } = render(<PageMetadata title="A" path="/a-clinica" />)

    rerender(<PageMetadata title="B" path="/marcar" />)

    expect(addressTags('link[rel="canonical"]')).toHaveLength(1)
    expect(addressTags('link[rel="canonical"]')[0]).toHaveAttribute(
      'href',
      'https://tempo.bytiago.com/marcar',
    )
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
