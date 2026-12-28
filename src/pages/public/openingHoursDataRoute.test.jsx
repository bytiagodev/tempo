import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { OpeningHoursRoute } from '@/components/OpeningHoursRoute'
import { demoHourRows } from '@/lib/openingHours.fixture'
import { openingHoursPath } from '@/lib/openingHoursLoader'
import { createOpeningHoursDataRoute } from '@/pages/public/openingHoursDataRoute'
import { PublicLayout } from '@/pages/public/PublicLayout'

function openAddress(fetchRows) {
  const router = createMemoryRouter(
    [
      {
        Component: OpeningHoursRoute,
        children: [
          {
            Component: PublicLayout,
            children: [createOpeningHoursDataRoute(fetchRows)],
          },
        ],
      },
    ],
    { initialEntries: [openingHoursPath] },
  )
  render(<RouterProvider router={router} />)
}

function notFoundHeading() {
  return screen.findByRole('heading', {
    level: 1,
    name: 'Página não encontrada',
  })
}

describe('the address the hours are read from', () => {
  it('shows the not found page, with the header and the footer', async () => {
    openAddress(async () => demoHourRows)

    expect(await notFoundHeading()).toBeVisible()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(
      await within(screen.getByRole('contentinfo')).findByText(
        '09:00–13:00 e 14:30–19:30',
      ),
    ).toBeVisible()
  })

  it('does not wait for the hours to say so', async () => {
    openAddress(() => new Promise(() => {}))

    expect(await notFoundHeading()).toBeVisible()
  })
})
