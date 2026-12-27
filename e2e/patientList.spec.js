import { expect, test } from '@playwright/test'
import { addAppointment, addPatient } from './support/agendaData.js'
import { pageHeading, signInAsDemo } from './support/backofficeSignIn.js'
import { runSql } from './support/database.js'

const namePrefix = 'Ensaio Lista'
const later = { fullName: `${namePrefix} Alberto`, phone: '936000201' }
const sooner = { fullName: `${namePrefix} Bruna Antónia`, phone: '936000202' }
const others = Array.from({ length: 30 }, (unused, place) => ({
  fullName: `${namePrefix} Zeta ${String(place + 1).padStart(2, '0')}`,
  phone: `9360003${String(place + 1).padStart(2, '0')}`,
}))
const patientData = /ensaio|alberto|bruna|9360002|9360003|936%20000/i

function removeListData() {
  runSql(
    `delete from public.appointments
     using public.patients
     where patients.id = appointments.patient_id
       and patients.full_name like :'pattern';
     delete from public.patients where full_name like :'pattern';`,
    { pattern: `${namePrefix} %` },
  )
}

function addListData() {
  removeListData()

  for (const [patient, lisbonDay] of [
    [later, '2032-03-11'],
    [sooner, '2032-03-10'],
  ]) {
    addAppointment({
      patientName: patient.fullName,
      phone: patient.phone,
      physiotherapistName: 'Joana Sarmento',
      lisbonDay,
      startTime: '10:00',
      endTime: '10:45',
      status: 'confirmada',
    })
  }
  others.forEach(addPatient)
}

test.beforeAll(addListData)
test.afterAll(removeListData)

function searchBox(page) {
  return page.getByRole('searchbox', { name: 'Procurar por nome ou telemóvel' })
}

function rows(page) {
  return page
    .getByRole('list', { name: 'Lista de pacientes' })
    .getByRole('link')
}

function watchAddresses(page) {
  const addresses = []
  page.on('request', (request) => addresses.push(request.url()))
  page.on('framenavigated', (frame) => addresses.push(frame.url()))

  return () =>
    addresses.filter((address) => patientData.test(decodeURI(address)))
}

function choice(page, group, name) {
  return page
    .getByRole('navigation', { name: group })
    .getByRole('link', { name, exact: true })
}

const firstWidthWithLinks = 768

function showsSelects(page) {
  return page.viewportSize().width < firstWidthWithLinks
}

function choiceSelect(page, group) {
  return page.getByRole('combobox', { name: group, exact: true })
}

async function choose(page, group, name) {
  if (showsSelects(page)) {
    await choiceSelect(page, group).selectOption({ label: name })
    return
  }

  await choice(page, group, name).click()
}

async function expectChosen(page, group, name) {
  if (showsSelects(page)) {
    await expect(
      choiceSelect(page, group).locator('option:checked'),
    ).toHaveText(name)
    return
  }

  await expect(choice(page, group, name)).toHaveAttribute(
    'aria-current',
    'true',
  )
}

async function expectOneVersionOfTheChoices(page) {
  const selects = showsSelects(page) ? 1 : 0

  for (const group of ['Mostrar', 'Ordenar por']) {
    await expect(choiceSelect(page, group)).toHaveCount(selects)
    await expect(page.getByRole('navigation', { name: group })).toHaveCount(
      1 - selects,
    )
  }
}

async function openList(page) {
  await page.goto('/gestao/pacientes')
  await expect(pageHeading(page, 'Pacientes')).toBeVisible()
  await expect(rows(page).first()).toBeVisible()
}

async function expectNoSidewaysScroll(page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
}

for (const profile of ['admin', 'reception']) {
  test(`${profile} finds a patient by name and by mobile with one search`, async ({
    page,
  }) => {
    await signInAsDemo(page, profile)
    const addressesWithPatientData = watchAddresses(page)
    await openList(page)

    await searchBox(page).fill('antonia bruna')
    await expect(rows(page)).toHaveCount(1)
    await expect(rows(page)).toContainText(sooner.fullName)
    await expect(rows(page)).toContainText('936 000 202')
    await expect(rows(page)).toContainText('10 de março, 10:00')

    await searchBox(page).fill('+351 936 000 201')
    await expect(rows(page)).toHaveCount(1)
    await expect(rows(page)).toContainText(later.fullName)

    await searchBox(page).fill('ninguém com este nome')
    await expect(page.getByText('Nenhum paciente encontrado.')).toBeVisible()

    await expectNoSidewaysScroll(page)
    expect(addressesWithPatientData()).toEqual([])
  })
}

test('the filter, the order and the next page work on what was searched', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')
  const addressesWithPatientData = watchAddresses(page)
  await openList(page)
  await expectOneVersionOfTheChoices(page)
  await searchBox(page).fill(namePrefix)

  await expect(page.getByText('32 pacientes')).toBeVisible()
  await expect(rows(page)).toHaveCount(25)
  await expect(rows(page).first()).toContainText(later.fullName)
  const firstPage = await rows(page).allTextContents()

  await choice(page, 'Páginas', 'Seguinte').click()
  await expect(page.getByText('Página 2 de 2')).toBeVisible()
  await expect(page).toHaveURL(/\/gestao\/pacientes\?pagina=2$/)
  await expect(rows(page)).toHaveCount(7)
  const secondPage = await rows(page).allTextContents()
  expect(new Set([...firstPage, ...secondPage]).size).toBe(32)

  await choose(page, 'Ordenar por', 'Próxima consulta')
  await expect(page).toHaveURL(/\/gestao\/pacientes\?ordem=proxima-consulta$/)
  await expect(rows(page).first()).toContainText(sooner.fullName)
  await expect(rows(page).nth(1)).toContainText(later.fullName)
  await expect(rows(page).nth(2)).toContainText('Sem consulta marcada')

  await choose(page, 'Mostrar', 'Com consulta marcada')
  await expect(rows(page)).toHaveCount(2)
  await choose(page, 'Mostrar', 'Sem consulta marcada')
  await expect(page.getByText('30 pacientes')).toBeVisible()
  await expect(searchBox(page)).toHaveValue(namePrefix)

  await expectNoSidewaysScroll(page)
  expect(addressesWithPatientData()).toEqual([])
})

test('a patient opens, and coming back keeps the search', async ({ page }) => {
  await signInAsDemo(page, 'reception')
  const addressesWithPatientData = watchAddresses(page)
  await openList(page)
  await searchBox(page).fill('bruna')
  await expect(rows(page)).toHaveCount(1)

  await rows(page).click()
  await expect(page).toHaveURL(/\/gestao\/pacientes\/[0-9a-f-]{36}$/)
  await expect(pageHeading(page, sooner.fullName)).toBeVisible()

  await page.goBack()
  await expect(searchBox(page)).toHaveValue('bruna')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText(sooner.fullName)
  expect(addressesWithPatientData()).toEqual([])
})

test('bad values and a page past the end fall back quietly', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')

  await page.goto('/gestao/pacientes?filtro=x&ordem=y&pagina=-3')
  await expect(rows(page).first()).toBeVisible()
  await expectChosen(page, 'Mostrar', 'Todos')

  await page.goto('/gestao/pacientes?pagina=9999')
  await expect(rows(page).first()).toBeVisible()
  await expect(page).not.toHaveURL(/pagina=9999/)
})
