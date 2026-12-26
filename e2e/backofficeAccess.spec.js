import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import {
  pageHeading,
  sidebarMenu,
  signInAsDemo,
  signInHeading,
  signInHeadingName,
  signInWithForm,
  wrongDetailsMessage,
} from './support/backofficeSignIn.js'

const defaultReturnAddress = '/gestao'
const backofficeAddresses = [
  '/gestao',
  '/gestao/agenda?dia=2030-01-07',
  '/gestao/pacientes',
  '/gestao/pacientes/paciente-de-teste',
  '/gestao/ausencias',
  '/gestao/horario',
  '/gestao/servicos',
  '/gestao/nao-existe',
]
const publicAddresses = [
  '/',
  '/lesoes-desportivas',
  '/dor-cronica',
  '/a-clinica',
  '/precos-e-contactos',
  '/marcar',
]
const receptionEntries = ['Painel', 'Agenda', 'Pacientes', 'Ausências']
const adminEntries = [...receptionEntries, 'Horário', 'Serviços']
const privateTablePattern = /\/rest\/v1\/(staff|patients|appointments)\b/
const agendaAddress = '/gestao/agenda?dia=2030-01-07'

async function openFromMenu(page, label, heading) {
  await sidebarMenu(page)
    .getByRole('link', { name: label, exact: true })
    .click()
  await expect(pageHeading(page, heading)).toBeVisible()
}

async function expectNoAccessPage(page) {
  await expect(pageHeading(page, 'Sem acesso a esta página')).toBeVisible()
  await expect(
    page.getByText('Só a Joana pode abrir esta página.'),
  ).toBeVisible()
}

test('a signed-out visitor lands on the sign-in page from every backoffice address', async ({
  page,
}) => {
  const requestedUrls = []
  page.on('request', (request) => requestedUrls.push(request.url()))

  for (const address of backofficeAddresses) {
    await page.goto(address)
    await expect(signInHeading(page)).toBeVisible()

    const signInUrl = new URL(page.url())
    expect(signInUrl.pathname).toBe('/gestao/entrar')
    const returnAddress = address === defaultReturnAddress ? null : address
    expect(signInUrl.searchParams.get('volta')).toBe(returnAddress)
    await expect(sidebarMenu(page)).toHaveCount(0)
    await expect(page.getByRole('navigation', { name: 'Menu' })).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      signInHeadingName,
    )
  }

  expect(requestedUrls.filter((url) => privateTablePattern.test(url))).toEqual(
    [],
  )
})

test('wrong details stay on the sign-in page, and the demo buttons are not shown there', async ({
  page,
}) => {
  await page.goto(agendaAddress)
  await expect(signInHeading(page)).toBeVisible()
  await expect(page.getByText('Demonstração com dados fictícios')).toHaveCount(
    0,
  )
  await expect(page.getByRole('button', { name: /Entrar como/ })).toHaveCount(0)

  await signInWithForm(page, {
    email: demoAccounts.admin.email,
    password: 'palavra-passe-errada',
  })

  await expect(page.getByRole('alert')).toHaveText(wrongDetailsMessage)
  await expect(signInHeading(page)).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/gestao/entrar')
})

test('right details return to the page first asked for, with its query string', async ({
  page,
}) => {
  await page.goto(agendaAddress)
  await expect(signInHeading(page)).toBeVisible()

  await signInWithForm(page, demoAccounts.admin)

  await expect(pageHeading(page, 'Agenda')).toBeVisible()
  const { pathname, search } = new URL(page.url())
  expect(pathname + search).toBe(agendaAddress)
})

test('reception sees four entries, opens them, and is refused the two admin pages', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')

  await expect(sidebarMenu(page).getByRole('link')).toHaveText(receptionEntries)
  await openFromMenu(page, 'Agenda', 'Agenda')
  await openFromMenu(page, 'Pacientes', /^Pacientes$/)
  await openFromMenu(page, 'Ausências', 'Ausências')
  await openFromMenu(page, 'Painel', 'Painel')

  for (const address of ['/gestao/horario', '/gestao/servicos']) {
    await page.goto(address)
    await expectNoAccessPage(page)
  }

  await page.getByRole('link', { name: 'Voltar ao Painel' }).click()
  await expect(pageHeading(page, 'Painel')).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/gestao')
})

test('Joana sees six entries in order and opens all six pages', async ({
  page,
}) => {
  await signInAsDemo(page, 'admin')

  await expect(sidebarMenu(page).getByRole('link')).toHaveText(adminEntries)
  await openFromMenu(page, 'Painel', 'Painel')
  await openFromMenu(page, 'Agenda', 'Agenda')
  await openFromMenu(page, 'Pacientes', /^Pacientes$/)
  await openFromMenu(page, 'Ausências', 'Ausências')
  await openFromMenu(page, 'Horário', 'Horário')
  await openFromMenu(page, 'Serviços', 'Serviços e preços')
})

test('sign out ends on the sign-in page, and Back does not show a backoffice page', async ({
  page,
}) => {
  await signInAsDemo(page, 'admin')
  await page.goto(agendaAddress)
  await expect(pageHeading(page, 'Agenda')).toBeVisible()

  await page.getByRole('button', { name: 'Sair', exact: true }).click()

  await expect(signInHeading(page)).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/gestao/entrar')

  await page.goBack()
  await expect(signInHeading(page)).toBeVisible()
  await expect(sidebarMenu(page)).toHaveCount(0)
})

test('switching from Joana to reception through /demo shows reception menu and refuses horario', async ({
  page,
}) => {
  await signInAsDemo(page, 'admin')
  await expect(sidebarMenu(page).getByRole('link')).toHaveText(adminEntries)

  await page.goto('/demo')
  await page.getByRole('button', { name: 'Entrar como receção' }).click()

  await expect(pageHeading(page, 'Painel')).toBeVisible()
  await expect(sidebarMenu(page).getByRole('link')).toHaveText(receptionEntries)
  await page.goto('/gestao/horario')
  await expectNoAccessPage(page)
})

test('no public page links to the backoffice or the demo page', async ({
  page,
}) => {
  for (const address of publicAddresses) {
    await page.goto(address)
    await expect(page.getByRole('main')).toBeVisible()

    const hrefs = await page
      .locator('a[href]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    const paths = hrefs.map((href) => new URL(href, page.url()).pathname)

    expect(
      paths.filter((path) => path === '/demo' || path.startsWith('/gestao')),
      `links on ${address}`,
    ).toEqual([])
  }
})
