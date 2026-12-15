import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { PublicLayout } from '@/pages/public/PublicLayout'

function renderLayout(initialPath = '/') {
  const router = createMemoryRouter(
    [
      {
        Component: PublicLayout,
        children: [
          {
            index: true,
            Component: () => (
              <>
                <h1>Início</h1>
                <a
                  href="/dor-cronica"
                  onClick={(event) => {
                    event.preventDefault()
                    router.navigate('/dor-cronica')
                  }}
                >
                  Ir para dor crónica
                </a>
              </>
            ),
          },
          { path: 'dor-cronica', Component: () => <h1>Dor crónica</h1> },
          { path: 'sem-titulo', Component: () => <p>Sem título</p> },
        ],
      },
    ],
    { initialEntries: [initialPath] },
  )

  render(<RouterProvider router={router} />)
  return router
}

describe('PublicLayout focus', () => {
  it('leaves the focus alone when the first page opens', async () => {
    renderLayout()

    await screen.findByRole('heading', { level: 1, name: 'Início' })

    expect(document.body).toHaveFocus()
  })

  it('moves focus to the new page heading when a link in the page is used', async () => {
    renderLayout()

    await userEvent.click(
      await screen.findByRole('link', { name: 'Ir para dor crónica' }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dor crónica' }),
    ).toHaveFocus()
  })

  it('moves focus to the new page heading when a header link is used', async () => {
    renderLayout()

    await userEvent.click(
      (await screen.findAllByRole('link', { name: 'Dor crónica' }))[0],
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dor crónica' }),
    ).toHaveFocus()
  })

  it('focuses the main content when the new page has no heading', async () => {
    const router = renderLayout()
    await screen.findByRole('heading', { level: 1, name: 'Início' })

    await router.navigate('/sem-titulo')
    await screen.findByText('Sem título')

    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
  })

  it('leaves the focus where the page put it', async () => {
    const router = renderLayout()
    await screen.findByRole('heading', { level: 1, name: 'Início' })
    const link = screen.getByRole('link', { name: 'Ir para dor crónica' })
    link.focus()

    await router.navigate('/')

    expect(link).toHaveFocus()
  })
})
