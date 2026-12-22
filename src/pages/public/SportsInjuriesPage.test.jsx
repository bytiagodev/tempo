import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { homeDataUnavailable } from '@/lib/firstVisit'
import { SportsInjuriesPage } from '@/pages/public/SportsInjuriesPage'

const assessment = {
  id: 'assessment',
  name: 'Avaliação inicial',
  duration_minutes: 60,
  price_cents: 4500,
}
const availableData = {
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

async function renderPage(
  firstVisitData = Promise.resolve(homeDataUnavailable),
) {
  const router = createMemoryRouter([
    {
      path: '/',
      Component: SportsInjuriesPage,
      loader: () => ({ firstVisitData }),
    },
  ])
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
}

describe('SportsInjuriesPage', () => {
  it('offers booking first and again at the end', async () => {
    await renderPage()

    const links = screen.getAllByRole('link')
    const bookingLinks = screen.getAllByRole('link', {
      name: 'Marcar consulta',
    })

    expect(links[0]).toBe(bookingLinks[0])
    expect(bookingLinks).toHaveLength(2)
    expect(bookingLinks[1]).toHaveAttribute('href', '/marcar')
    expect(links.at(-1)).toHaveAttribute('href', 'tel:000000000')
  })

  it('opens with the next free times, each linking to its own booking', async () => {
    await renderPage(Promise.resolve(availableData))

    const freeTimes = within(
      await screen.findByRole('list', {
        name: 'Próximas vagas para avaliação',
      }),
    )
    const freeTime = freeTimes.getByRole('link', { name: 'terça 10:30' })

    expect(freeTime).toHaveAttribute(
      'href',
      availableData.firstVisit.freeTimes[0].path,
    )
    expect(screen.getAllByRole('link')[0]).toBe(freeTime)
    expect(screen.getByText(/Avaliação inicial, 60 min/)).toHaveTextContent(
      /45\s€/,
    )
  })

  it('appears before the free times arrive, with a way to book', async () => {
    await renderPage(new Promise(() => {}))

    expect(screen.queryByText(/vagas/i)).not.toBeInTheDocument()
    expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/marcar')
  })
})
