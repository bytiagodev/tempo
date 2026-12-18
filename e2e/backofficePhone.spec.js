import { expect, test } from '@playwright/test'
import { pageHeading, signInAsDemo } from './support/backofficeSignIn.js'

const phoneCases = [
  {
    profile: 'reception',
    entries: ['Painel', 'Agenda', 'Pacientes', 'Ausências'],
  },
  {
    profile: 'admin',
    entries: [
      'Painel',
      'Agenda',
      'Pacientes',
      'Ausências',
      'Horário',
      'Serviços',
    ],
  },
]

for (const { profile, entries } of phoneCases) {
  test(`the phone menu lists the entries of ${profile} and opens one`, async ({
    page,
  }) => {
    await signInAsDemo(page, profile)

    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    const menu = page
      .getByRole('dialog', { name: 'Menu' })
      .getByRole('navigation', { name: 'Menu' })
    await expect(menu.getByRole('link')).toHaveText(entries)

    await menu.getByRole('link', { name: 'Agenda', exact: true }).click()
    await expect(pageHeading(page, 'Agenda')).toBeVisible()
  })
}
