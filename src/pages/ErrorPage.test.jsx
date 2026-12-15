import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorPage } from '@/pages/ErrorPage'

function failToLoadChunk() {
  return Promise.reject(
    new TypeError('Failed to fetch dynamically imported module'),
  )
}

function renderPageWhoseChunkFails() {
  const router = createMemoryRouter(
    [
      { path: '/', Component: () => <p>Início</p> },
      {
        path: '/marcar',
        ErrorBoundary: ErrorPage,
        lazy: failToLoadChunk,
      },
    ],
    { initialEntries: ['/marcar'] },
  )

  render(<RouterProvider router={router} />)
}

describe('ErrorPage', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('tells the visitor what happened when a page cannot be loaded', async () => {
    renderPageWhoseChunkFails()

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Não foi possível mostrar a página',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/atualizada enquanto esta página/)).toBeVisible()
  })

  it('offers to try again, to go home and to call', async () => {
    renderPageWhoseChunkFails()

    await screen.findByRole('heading', { level: 1 })

    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Voltar ao início' }),
    ).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: '000 000 000' })).toHaveAttribute(
      'href',
      'tel:000000000',
    )
  })

  it('reloads the page when the visitor tries again', async () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    renderPageWhoseChunkFails()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Tentar de novo' }),
    )

    expect(reload).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })
})
