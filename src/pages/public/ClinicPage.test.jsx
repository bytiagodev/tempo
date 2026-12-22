import { render, screen, within } from '@testing-library/react'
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

  it('never presents the models in the photographs as Joana or Duarte', async () => {
    renderAt(clinicPage.path)
    await screen.findByRole('heading', { level: 1 })

    for (const image of screen.getAllByRole('img')) {
      expect(image.getAttribute('alt')).not.toMatch(/joana|duarte/i)
    }
  })

  it.each([
    [
      'Joana Sarmento',
      'Dez anos de experiência em lesões desportivas e dor crónica.',
    ],
    [
      'Duarte Meireles',
      'Seis anos de experiência em lesões de corrida, dor lombar e dor cervical.',
    ],
  ])(
    'names %s in the team, with their experience',
    async (name, background) => {
      renderAt(clinicPage.path)

      const heading = await screen.findByRole('heading', { name })
      const member = within(heading.closest('li'))

      expect(heading).toBeVisible()
      expect(member.getByText('Fisioterapeuta')).toBeVisible()
      expect(member.getByText(background)).toBeVisible()
    },
  )

  it('says the patient can keep the same person from start to finish', async () => {
    renderAt(clinicPage.path)

    expect(
      await screen.findByRole('heading', {
        name: 'A mesma pessoa do início ao fim',
      }),
    ).toBeVisible()
    expect(
      screen.getByText(
        'Ao marcar, pode escolher quem fez a avaliação. As dúvidas que surgem pelo caminho vão para quem já conhece o caso.',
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
