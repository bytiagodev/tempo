import { expect, test } from '@playwright/test'
import { pageHeading, signInAsDemo } from './support/backofficeSignIn.js'
import { runSql, selectRows } from './support/database.js'
import {
  addPatient,
  findPatientsByPhone,
  removePatientsNamed,
} from './support/patientData.js'

const namePrefix = 'Ensaio Edição'
const existing = {
  fullName: `${namePrefix} Maria da Conceição Albuquerque`,
  phone: '936000601',
  email: 'ensaio.edicao@exemplo-inventado.pt',
  nif: '123456789',
  note: 'Prefere vir ao fim da tarde.',
}
const newPhone = '936000602'
const newName = `${namePrefix} Nova Pessoa`
const patientData = /ensaio|9360006|123456789|exemplo-inventado/i

function addData() {
  removePatientsNamed(namePrefix)
  addPatient(existing)
  runSql(
    `insert into public.appointments
       (patient_id, service_id, physiotherapist_id, starts_at, ends_at, status, source)
     select
       patients.id,
       services.id,
       physiotherapists.id,
       public.lisbon_timestamp(history.day, '10:00'),
       public.lisbon_timestamp(history.day, '10:45'),
       history.status,
       'rececao'::public.appointment_source
     from public.patients, public.services, public.physiotherapists,
       (
         values
           (date '2019-03-19', 'concluida'::public.appointment_status),
           (date '2032-04-20', 'confirmada'::public.appointment_status)
       ) as history (day, status)
     where patients.phone = :'phone'
       and patients.full_name like :'pattern'
       and services.name = 'Sessão de fisioterapia'
       and physiotherapists.full_name = 'Joana Sarmento';`,
    { phone: existing.phone, pattern: `${namePrefix} %` },
  )
}

function appointmentsOfExisting() {
  return selectRows(
    `select appointments.*
     from public.appointments
     join public.patients on patients.id = appointments.patient_id
     where patients.phone = :'phone'
     order by appointments.starts_at`,
    { phone: existing.phone },
  )
}

test.beforeEach(addData)
test.afterAll(() => removePatientsNamed(namePrefix))

function watchAddresses(page) {
  const addresses = []
  page.on('request', (request) => addresses.push(request.url()))
  page.on('framenavigated', (frame) => addresses.push(frame.url()))

  return () =>
    addresses.filter((address) => patientData.test(decodeURI(address)))
}

const textbox = (page, name) => page.getByRole('textbox', { name, exact: true })

function formFields(page) {
  return {
    name: textbox(page, 'Nome'),
    phone: textbox(page, 'Telemóvel'),
    email: textbox(page, 'Email (opcional)'),
    nif: textbox(page, 'NIF (opcional)'),
    note: textbox(page, 'Nota interna (opcional)'),
  }
}

const notice = (page) => page.getByRole('main').getByRole('alert')

function searchBox(page) {
  return page.getByRole('searchbox', { name: 'Procurar por nome ou telemóvel' })
}

function listRows(page) {
  return page
    .getByRole('list', { name: 'Lista de pacientes' })
    .getByRole('link')
}

async function openRecord(page, fullName) {
  await page.goto('/gestao/pacientes')
  await searchBox(page).fill(fullName)
  await expect(listRows(page)).toHaveCount(1)
  await listRows(page).click()
  await expect(pageHeading(page, fullName)).toBeVisible()
}

async function openEditForm(page) {
  await openRecord(page, existing.fullName)
  await page.getByRole('link', { name: 'Editar' }).click()
  await expect(formFields(page).name).toHaveValue(existing.fullName)
}

async function openNewForm(page) {
  await page.goto('/gestao/pacientes')
  await page.getByRole('link', { name: 'Novo paciente' }).click()
  await expect(pageHeading(page, 'Novo paciente')).toBeVisible()
}

async function expectComfortableForm(page) {
  const problems = await page.getByRole('main').evaluate((main) => {
    const root = document.documentElement
    const controls = [...main.querySelectorAll('input, textarea, button, a')]

    return {
      sidewaysScroll: root.scrollWidth - root.clientWidth,
      shortControls: controls.filter(
        (control) => control.getBoundingClientRect().height < 40,
      ).length,
      smallFieldText: controls.filter(
        (control) =>
          control.matches('input, textarea') &&
          parseFloat(getComputedStyle(control).fontSize) < 16,
      ).length,
    }
  })

  expect(problems).toEqual({
    sidewaysScroll: 0,
    shortControls: 0,
    smallFieldText: 0,
  })
}

async function loseTheFirstReply(page, functionName) {
  await page.route(
    `**/rest/v1/rpc/${functionName}`,
    async (route) => {
      await route.fetch()
      await route.abort()
    },
    { times: 1 },
  )
}

async function signOut(page) {
  const menuButton = page.getByRole('button', { name: 'Menu', exact: true })

  if (await menuButton.isVisible()) await menuButton.click()
  await page.getByRole('button', { name: 'Sair', exact: true }).click()
}

for (const profile of ['admin', 'reception']) {
  test(`${profile} creates a patient and lands on the record`, async ({
    page,
  }) => {
    await signInAsDemo(page, profile)
    const addressesWithPatientData = watchAddresses(page)
    await openNewForm(page)
    await expectComfortableForm(page)
    const fields = formFields(page)

    await fields.name.fill(newName)
    await fields.phone.fill('936 000 602')
    await fields.nif.fill('000 000 000')
    await page.getByRole('button', { name: 'Criar paciente' }).click()
    await expect(fields.nif).toBeFocused()
    await expect(fields.nif).toHaveAccessibleDescription(
      'Este NIF não é válido.',
    )

    await fields.nif.fill('100 000 010')
    await fields.note.fill('Às terças.')
    await page.getByRole('button', { name: 'Criar paciente' }).click()

    await expect(pageHeading(page, newName)).toBeVisible()
    await expect(page.getByText('Paciente criado.')).toBeVisible()
    await expect(page).toHaveURL(/\/gestao\/pacientes\/[0-9a-f-]{36}$/)
    expect(findPatientsByPhone(newPhone)).toMatchObject([
      { full_name: newName, nif: '100000010', internal_note: 'Às terças.' },
    ])

    await page.getByRole('link', { name: 'Voltar aos pacientes' }).click()
    await expect(pageHeading(page, 'Pacientes')).toBeVisible()
    await searchBox(page).fill(newName)
    await expect(listRows(page)).toHaveCount(1)
    expect(addressesWithPatientData()).toEqual([])
  })

  test(`${profile} edits a patient and keeps the history`, async ({ page }) => {
    await signInAsDemo(page, profile)
    const addressesWithPatientData = watchAddresses(page)
    const before = appointmentsOfExisting()
    await openEditForm(page)
    await expectComfortableForm(page)
    const changedName = `${namePrefix} Maria Alterada`

    await formFields(page).name.fill(changedName)
    await formFields(page).email.fill('')
    await page.getByRole('button', { name: 'Guardar alterações' }).click()

    await expect(pageHeading(page, changedName)).toBeVisible()
    await expect(page.getByText('Alterações guardadas.')).toBeVisible()
    await expect(page.getByText('Sem email')).toBeVisible()
    await expect(
      page
        .getByRole('region', { name: 'Próximas consultas' })
        .getByRole('link'),
    ).toHaveText([/20 de abril de 2032/])
    await expect(
      page
        .getByRole('region', { name: 'Consultas anteriores' })
        .getByRole('link'),
    ).toHaveText([/19 de março de 2019/])
    expect(appointmentsOfExisting()).toEqual(before)

    await page.getByRole('link', { name: 'Voltar aos pacientes' }).click()
    await expect(searchBox(page)).toHaveValue(existing.fullName)
    await searchBox(page).fill(changedName)
    await expect(listRows(page)).toContainText([changedName])
    expect(addressesWithPatientData()).toEqual([])
  })
}

test('a duplicate is refused with a link to that patient', async ({ page }) => {
  await signInAsDemo(page, 'reception')
  await openNewForm(page)

  await formFields(page).name.fill(existing.fullName.toUpperCase())
  await formFields(page).phone.fill(existing.phone)
  await page.getByRole('button', { name: 'Criar paciente' }).click()

  await expect(notice(page)).toContainText(
    'Já existe um paciente com este nome e telemóvel.',
  )
  await expect(formFields(page).phone).toHaveValue(existing.phone)
  await notice(page)
    .getByRole('link', { name: 'Abrir a ficha desse paciente' })
    .click()
  await expect(pageHeading(page, existing.fullName)).toBeVisible()
  expect(findPatientsByPhone(existing.phone)).toHaveLength(1)
})

test('a change made meanwhile is shown before anything is saved over it', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')
  await openEditForm(page)
  const fields = formFields(page)
  await fields.note.fill('Só de manhã.')
  runSql(
    `update public.patients
     set email = 'outra@exemplo-inventado.pt', internal_note = 'Às quintas.'
     where phone = :'phone';`,
    { phone: existing.phone },
  )

  await page.getByRole('button', { name: 'Guardar alterações' }).click()

  await expect(notice(page)).toContainText('nada foi guardado')
  await expect(fields.note).toHaveValue('Só de manhã.')
  await expect(fields.note).toHaveAccessibleDescription(
    /Na ficha está agora: Às quintas\./,
  )
  await expect(fields.email).toHaveValue('outra@exemplo-inventado.pt')
  await expectComfortableForm(page)
  expect(findPatientsByPhone(existing.phone)).toMatchObject([
    { internal_note: 'Às quintas.' },
  ])

  await page.getByRole('button', { name: 'Guardar mesmo assim' }).click()

  await expect(page.getByText('Alterações guardadas.')).toBeVisible()
  expect(findPatientsByPhone(existing.phone)).toMatchObject([
    { internal_note: 'Só de manhã.', email: 'outra@exemplo-inventado.pt' },
  ])
})

test('saving again after a lost reply creates one patient', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')
  await openNewForm(page)
  await formFields(page).name.fill(newName)
  await formFields(page).phone.fill(newPhone)
  await loseTheFirstReply(page, 'create_patient')

  await page.getByRole('button', { name: 'Criar paciente' }).click()
  await expect(notice(page)).toContainText('Não foi possível guardar.')
  await expect(formFields(page).name).toHaveValue(newName)

  await formFields(page).note.fill('Às terças.')
  await page.getByRole('button', { name: 'Criar paciente' }).click()

  await expect(pageHeading(page, newName)).toBeVisible()
  expect(findPatientsByPhone(newPhone)).toMatchObject([
    { internal_note: 'Às terças.' },
  ])
})

test('saving again after a lost reply reports no conflict', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')
  await openEditForm(page)
  await formFields(page).note.fill('Primeira nota.')
  await loseTheFirstReply(page, 'update_patient')

  await page.getByRole('button', { name: 'Guardar alterações' }).click()
  await expect(notice(page)).toContainText('Não foi possível guardar.')
  await formFields(page).note.fill('Segunda nota.')
  await page.getByRole('button', { name: 'Guardar alterações' }).click()

  await expect(page.getByText('Alterações guardadas.')).toBeVisible()
  expect(findPatientsByPhone(existing.phone)).toMatchObject([
    { internal_note: 'Segunda nota.' },
  ])
})

test('the appointment panel links to the record', async ({ page }) => {
  await signInAsDemo(page, 'reception')
  await openRecord(page, existing.fullName)
  await page
    .getByRole('region', { name: 'Próximas consultas' })
    .getByRole('link')
    .click()

  await page
    .getByRole('dialog', { name: existing.fullName })
    .getByRole('link', { name: 'Ver ficha do paciente' })
    .click()

  await expect(pageHeading(page, existing.fullName)).toBeVisible()
  await expect(page).toHaveURL(/\/gestao\/pacientes\/[0-9a-f-]{36}$/)
})

test('after signing out, back shows nothing that was typed', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')
  await openEditForm(page)
  await formFields(page).note.fill('Nota por guardar.')

  await signOut(page)
  await expect(pageHeading(page, 'Entrar na gestão')).toBeVisible()
  await page.goBack()

  await expect(pageHeading(page, 'Entrar na gestão')).toBeVisible()
  await expect(
    page.getByRole('textbox', { name: 'NIF (opcional)' }),
  ).toHaveCount(0)
  await expect(page.getByText(existing.fullName)).toHaveCount(0)
})
