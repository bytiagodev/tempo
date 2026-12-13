import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SiteHeader } from '@/components/SiteHeader'

function renderHeader(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <SiteHeader />
    </MemoryRouter>,
  )
}

function menuControl() {
  return screen.getByRole('button', { name: 'Menu' })
}

function menuDialog() {
  return screen.getByRole('dialog', { hidden: true })
}

async function openMenu() {
  const user = userEvent.setup()
  await user.click(menuControl())
  return user
}

describe('SiteHeader', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('marks only the current page', () => {
    renderHeader('/dor-cronica')
    const navigation = within(
      screen.getByRole('navigation', { name: 'Principal' }),
    )

    expect(
      navigation.getByRole('link', { name: 'Dor crónica' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      navigation.getByRole('link', { name: 'A Joana' }),
    ).not.toHaveAttribute('aria-current')
  })

  it.each([
    ['/', 0],
    ['/dor-cronica', 2],
  ])('on %s, opens the hinge of the logo on %i shapes', (path, shapeCount) => {
    renderHeader(path)

    expect(
      screen
        .getByRole('banner')
        .getElementsByClassName('motion-safe:animate-hinge-open'),
    ).toHaveLength(shapeCount)
  })

  it('offers booking as a link', () => {
    renderHeader()

    expect(screen.getByRole('link', { name: 'Marcar' })).toHaveAttribute(
      'href',
      '/marcar',
    )
  })

  it('opens the menu and says so on its control', async () => {
    renderHeader()
    expect(menuControl()).toHaveAttribute('aria-expanded', 'false')

    await openMenu()

    expect(menuDialog()).toHaveAttribute('open')
    expect(menuControl()).toHaveAttribute('aria-expanded', 'true')
  })

  it('closes the menu with its close button', async () => {
    renderHeader()
    const user = await openMenu()

    await user.click(screen.getByRole('button', { name: 'Fechar' }))

    expect(menuDialog()).not.toHaveAttribute('open')
    expect(menuControl()).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes the menu on Escape', async () => {
    renderHeader()
    await openMenu()

    fireEvent(menuDialog(), new Event('cancel', { cancelable: true }))

    expect(menuDialog()).not.toHaveAttribute('open')
  })

  it('closes the menu after following one of its links', async () => {
    renderHeader()
    const user = await openMenu()

    await user.click(
      within(menuDialog()).getByRole('link', { name: 'A Joana' }),
    )

    expect(menuDialog()).not.toHaveAttribute('open')
  })

  it('closes the menu when the screen gets wide enough for the full navigation', async () => {
    const fullNavigation = Object.assign(new EventTarget(), { matches: false })
    vi.spyOn(window, 'matchMedia').mockReturnValue(fullNavigation)
    renderHeader()
    await openMenu()

    act(() => {
      fullNavigation.dispatchEvent(
        Object.assign(new Event('change'), { matches: true }),
      )
    })

    expect(menuDialog()).not.toHaveAttribute('open')
  })
})
