import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { OpeningHoursList } from '@/components/OpeningHoursList'
import { OpeningHoursRoute } from '@/components/OpeningHoursRoute'
import { PhysiotherapyJsonLd } from '@/components/PhysiotherapyJsonLd'
import {
  createOpeningHoursLoader,
  openingHoursPath,
} from '@/lib/openingHoursLoader'

const saturdayOnly = [
  { weekday: 6, starts_at: '09:00:00', ends_at: '13:00:00' },
]
const mondayOnly = [{ weekday: 1, starts_at: '08:00:00', ends_at: '12:00:00' }]

function Page() {
  return (
    <>
      <OpeningHoursList />
      <PhysiotherapyJsonLd />
    </>
  )
}

function renderPages(fetchRows) {
  const router = createMemoryRouter([
    {
      Component: OpeningHoursRoute,
      children: [
        { path: '/', Component: Page },
        { path: '/outra', Component: Page },
      ],
    },
    { path: openingHoursPath, loader: createOpeningHoursLoader(fetchRows) },
  ])
  const { container } = render(<RouterProvider router={router} />)

  return { router, container }
}

function readJsonLd(container) {
  return JSON.parse(
    container.querySelector('script[type="application/ld+json"]').textContent,
  )
}

describe('OpeningHoursRoute', () => {
  it('shows the page at once and no hours while they load', async () => {
    const { container } = renderPages(() => new Promise(() => {}))

    const placeholder = await screen.findByText('Segunda a sexta')

    expect(placeholder.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(container).not.toHaveTextContent(/09:00|14:30|Não foi possível/)
    expect(readJsonLd(container)).not.toHaveProperty(
      'openingHoursSpecification',
    )
  })

  it('shows the hours of the clinic, on the page and to search engines', async () => {
    const { container } = renderPages(async () => saturdayOnly)

    expect(await screen.findByText('09:00–13:00')).toBeVisible()
    expect(screen.getByText('Segunda a sexta')).toBeVisible()
    expect(readJsonLd(container).openingHoursSpecification).toEqual([
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['https://schema.org/Saturday'],
        opens: '09:00',
        closes: '13:00',
      },
    ])
  })

  it('says to call when the hours cannot be read, and tells search engines nothing', async () => {
    const { container } = renderPages(async () => {
      throw new Error('offline')
    })

    expect(
      await screen.findByText(/Não foi possível carregar o horário\./),
    ).toHaveTextContent(
      'Não foi possível carregar o horário. Ligue para a clínica.',
    )
    expect(
      screen.getByRole('link', { name: 'Ligue para a clínica' }),
    ).toHaveAttribute('href', 'tel:000000000')
    expect(readJsonLd(container)).not.toHaveProperty(
      'openingHoursSpecification',
    )
  })

  it('reads the hours once for a page, and again for the next one', async () => {
    const fetchRows = vi
      .fn()
      .mockResolvedValueOnce(saturdayOnly)
      .mockResolvedValue(mondayOnly)
    const { router } = renderPages(fetchRows)
    await screen.findByText('09:00–13:00')

    await act(() => router.navigate('/?servico=1'))

    expect(fetchRows).toHaveBeenCalledTimes(1)

    await act(() => router.navigate('/outra'))

    expect(await screen.findByText('08:00–12:00')).toBeVisible()
    expect(screen.queryByText('09:00–13:00')).not.toBeInTheDocument()
    expect(fetchRows).toHaveBeenCalledTimes(2)
  })
})
