import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { PricesContactPage } from '@/pages/public/PricesContactPage'

const services = [
  {
    id: 'assessment',
    name: 'Avaliação inicial',
    description: 'Conversa, observação e plano.',
    duration_minutes: 60,
    session_count: 1,
    price_cents: 4500,
  },
  {
    id: 'session',
    name: 'Sessão de fisioterapia',
    description: 'Depois da avaliação.',
    duration_minutes: 45,
    session_count: 1,
    price_cents: 3500,
  },
  {
    id: 'pack',
    name: 'Pack de 10 sessões',
    description: '',
    duration_minutes: 45,
    session_count: 10,
    price_cents: 32000,
  },
]

async function renderPage(loaderData) {
  const router = createMemoryRouter([
    { path: '/', Component: PricesContactPage, loader: () => loaderData },
  ])
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
}

describe('PricesContactPage', () => {
  it('shows every price openly, with what the pack saves', async () => {
    await renderPage({ services })

    const [assessment, session, pack] = within(
      screen.getByRole('list'),
    ).getAllByRole('listitem')

    expect(assessment).toHaveTextContent(/Avaliação inicial.*45\s€.*60 min/)
    expect(session).toHaveTextContent(/Sessão de fisioterapia.*35\s€.*45 min/)
    expect(pack).toHaveTextContent(/320\s€.*10 sessões de 45 min/)
    expect(pack).toHaveTextContent(/32\s€ por sessão\. Poupa 30\s€\./)
  })

  it('asks nothing about a pack that is turned off', async () => {
    await renderPage({ services: services.slice(0, 2) })

    expect(screen.queryByText(/pack/i)).not.toBeInTheDocument()
    expect(
      screen.getByText('Posso marcar para a minha mãe ou para o meu pai?'),
    ).toBeInTheDocument()
  })

  it('keeps the pack question while there is a pack', async () => {
    await renderPage({ services })

    expect(
      screen.getByText('Tenho de comprar o pack logo no início?'),
    ).toBeInTheDocument()
  })

  it('lets the reader book or call', async () => {
    await renderPage({ services })

    expect(
      screen.getAllByRole('link', { name: 'Marcar consulta' })[0],
    ).toHaveAttribute('href', '/marcar')
    expect(
      screen.getByRole('link', { name: 'ligue para a clínica' }),
    ).toHaveAttribute('href', 'tel:000000000')
  })

  it('shows the number once, on the call button', async () => {
    await renderPage({ services })

    expect(
      screen.getByRole('link', { name: 'Ligar para o 000 000 000' }),
    ).toHaveAttribute('href', 'tel:000000000')
    expect(screen.getAllByText(/000 000 000/)).toHaveLength(1)
  })

  it('points to the phone when the prices could not be loaded', async () => {
    await renderPage({ services: null })

    expect(
      screen.getByText(/Não foi possível carregar os preços/),
    ).toBeVisible()
    expect(
      screen.getAllByRole('link', { name: 'ligue para a clínica' })[0],
    ).toHaveAttribute('href', 'tel:000000000')
  })

  it('keeps the rest of the page when the prices could not be loaded', async () => {
    await renderPage({ services: null })

    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Seguro de saúde' }),
    ).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Como chegar' })).toBeVisible()
  })

  it('explains why the price list is empty when there are no active services', async () => {
    await renderPage({ services: [] })

    expect(screen.getByText('Não há serviços ativos.')).toBeVisible()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Seguro de saúde' }),
    ).toBeVisible()
  })
})
