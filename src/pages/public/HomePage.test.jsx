import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { homeDataUnavailable } from '@/lib/firstVisit'
import { HomePage } from '@/pages/public/HomePage'

const assessment = {
  id: 'assessment',
  name: 'Avaliação inicial',
  duration_minutes: 60,
  price_cents: 4500,
}
const availableHomeData = {
  services: [assessment],
  firstVisit: {
    service: assessment,
    freeTimes: [
      {
        slot: '2026-12-15T10:30:00.000Z',
        dayLabel: 'terça',
        time: '10:30',
        path: '/marcar?servico=assessment&fisioterapeuta=qualquer&dia=2026-12-15&hora=10%3A30',
      },
    ],
  },
}

async function renderHomePage(homeData = Promise.resolve(homeDataUnavailable)) {
  const router = createMemoryRouter([
    { path: '/', Component: HomePage, loader: () => ({ homeData }) },
  ])
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
}

describe('HomePage', () => {
  it('sends each audience to its own page', async () => {
    await renderHomePage()

    expect(
      screen.getByRole('link', { name: 'Lesões desportivas' }),
    ).toHaveAttribute('href', '/lesoes-desportivas')
    expect(screen.getByRole('link', { name: 'Dor crónica' })).toHaveAttribute(
      'href',
      '/dor-cronica',
    )
  })

  it('offers booking first', async () => {
    await renderHomePage()

    const [firstLink] = screen.getAllByRole('link')

    expect(firstLink).toHaveTextContent('Marcar consulta')
    expect(firstLink).toHaveAttribute('href', '/marcar')
  })

  it('shows the next free time and links to that choice', async () => {
    await renderHomePage(Promise.resolve(availableHomeData))

    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'Fisioterapia nos Carvalhos',
    })
    const hero = within(heading.closest('section'))
    const nextFreeTime = await hero.findByRole('link', {
      name: 'Próxima vaga terça, 10:30',
    })

    expect(nextFreeTime).toHaveAttribute(
      'href',
      availableHomeData.firstVisit.freeTimes[0].path,
    )
    expect(hero.getByText('Avaliação inicial')).toBeVisible()
    expect(hero.getByText(/60 min, 45\s€/)).toBeVisible()
  })

  it('offers booking before the assessment price and free times arrive', async () => {
    await renderHomePage(new Promise(() => {}))

    expect(
      screen.getByRole('link', { name: 'Marcar consulta' }),
    ).toHaveAttribute('href', '/marcar')
    expect(screen.queryByText('Avaliação inicial')).not.toBeInTheDocument()
    expect(screen.queryByText(/vaga/i)).not.toBeInTheDocument()
  })

  it('names the pack only while there is one', async () => {
    await renderHomePage(
      Promise.resolve({ ...availableHomeData, offersPack: false }),
    )

    expect(
      await screen.findByRole('link', { name: 'Preços, pagamento e seguros' }),
    ).toHaveAttribute('href', '/precos-e-contactos')
    expect(screen.queryByText(/Pack de sessões/)).not.toBeInTheDocument()
  })

  it('shows what the first visit involves for the chosen part of the body', async () => {
    const user = userEvent.setup()
    await renderHomePage(Promise.resolve(availableHomeData))
    const choices = within(screen.getByRole('group', { name: 'Onde dói?' }))

    expect(choices.getByRole('radio', { name: 'Joelho' })).toBeChecked()
    await user.click(choices.getByRole('radio', { name: 'Ombro' }))

    expect(screen.getByRole('heading', { name: 'Ombro' })).toBeInTheDocument()
    expect(screen.getByText(/vestir um casaco/)).toBeInTheDocument()
    expect(
      within(
        screen.getByRole('list', { name: 'Próximas vagas para avaliação' }),
      ).getByRole('link', { name: 'terça, 10:30' }),
    ).toHaveAttribute('href', availableHomeData.firstVisit.freeTimes[0].path)
  })
})
