import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { redirectToClinicPage } from '@/lib/legacyRedirects'
import { clinicPage } from '@/lib/publicPages'
import { practice } from '@/lib/practice'
import { ClinicPage } from '@/pages/public/ClinicPage'

function renderAt(path) {
  const router = createMemoryRouter(
    [
      { path: clinicPage.path, Component: ClinicPage },
      { path: '/a-joana', loader: redirectToClinicPage },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('ClinicPage', () => {
  it('reads the directions from the practice details', async () => {
    renderAt(clinicPage.path)

    expect(await screen.findByText(practice.gettingThere)).toBeVisible()
  })

  it('never presents the model in the photograph as Joana', async () => {
    renderAt(clinicPage.path)
    await screen.findByRole('heading', { level: 1 })

    for (const image of screen.getAllByRole('img')) {
      expect(image.getAttribute('alt')).not.toMatch(/joana/i)
    }
  })

  it('names the physiotherapist in the team', async () => {
    renderAt(clinicPage.path)

    expect(
      await screen.findByRole('heading', { name: 'Joana Sarmento' }),
    ).toBeVisible()
  })

  it('says what the physiotherapist has experience in', async () => {
    renderAt(clinicPage.path)

    expect(
      await screen.findByText(
        'Dez anos de experiência em lesões desportivas e dor crónica.',
      ),
    ).toBeVisible()
  })

  it('shows no licence number or register link while there is none', async () => {
    renderAt(clinicPage.path)
    await screen.findByRole('heading', { level: 1 })

    expect(screen.queryByText(/Cédula profissional/)).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /registo da Ordem/ }),
    ).not.toBeInTheDocument()
  })

  it('sends the old address of the Joana page to the clinic page', async () => {
    const router = renderAt('/a-joana')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'A clínica' }),
    ).toBeVisible()
    expect(router.state.location.pathname).toBe(clinicPage.path)
  })
})
