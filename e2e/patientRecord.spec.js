import { expect, test } from '@playwright/test'
import { pageHeading, signInAsDemo } from './support/backofficeSignIn.js'
import { runSql } from './support/database.js'

const namePrefix = 'Ensaio Ficha'
const patient = {
  fullName: `${namePrefix} Maria da Conceição Albuquerque`,
  phone: '936000401',
  email: 'ensaio.ficha.com.um.endereco.muito.comprido@exemplo-inventado.pt',
  nif: '123456789',
  note: 'Prefere vir ao fim da tarde. NotaSemEspacosNenhunsParaVerSeQuebraSemSairDoEcraDoTelemovel',
}
const regular = { fullName: `${namePrefix} Habitual`, phone: '936000402' }
const newcomer = { fullName: `${namePrefix} Sem Dados`, phone: '936000403' }
const patientData = /ensaio|9360004|123456789|exemplo-inventado/i
const unknownPatient = '00000000-0000-4000-8000-000000000000'

const history = [
  ['2019-03-12', 'concluida'],
  ['2019-04-09', 'faltou'],
  ['2019-05-14', 'cancelada'],
  ['2019-06-11', 'confirmada'],
  ['2032-04-13', 'confirmada'],
  ['2032-05-11', 'cancelada'],
]

function removeRecordData() {
  runSql(
    `delete from public.appointments
     using public.patients
     where patients.id = appointments.patient_id
       and patients.full_name like :'pattern';
     delete from public.patients where full_name like :'pattern';`,
    { pattern: `${namePrefix} %` },
  )
}

function addPatient({ fullName, phone, email = '', nif = '', note = '' }) {
  runSql(
    `insert into public.patients (full_name, phone, email, nif, internal_note)
     values (
       :'full_name', :'phone', nullif(:'email', ''), nullif(:'nif', ''),
       nullif(:'note', '')
     );`,
    { full_name: fullName, phone, email, nif, note },
  )
}

function addAppointment({ phone }, lisbonDay, status) {
  runSql(
    `insert into public.appointments
       (patient_id, service_id, physiotherapist_id, starts_at, ends_at, status, source)
     select
       patients.id,
       services.id,
       physiotherapists.id,
       public.lisbon_timestamp(:'day', '10:00'),
       public.lisbon_timestamp(:'day', '10:45'),
       :'status'::public.appointment_status,
       'rececao'::public.appointment_source
     from public.patients, public.services, public.physiotherapists
     where patients.phone = :'phone'
       and patients.full_name like :'pattern'
       and services.name = 'Sessão de fisioterapia'
       and physiotherapists.full_name = 'Joana Sarmento';`,
    { phone, day: lisbonDay, status, pattern: `${namePrefix} %` },
  )
}

function addRecordData() {
  removeRecordData()
  ;[patient, regular, newcomer].forEach(addPatient)

  for (const [lisbonDay, status] of history) {
    addAppointment(patient, lisbonDay, status)
  }
  for (let week = 1; week <= 12; week += 1) {
    const day = String(week).padStart(2, '0')
    addAppointment(regular, `2018-10-${day}`, 'concluida')
  }
}

test.beforeAll(addRecordData)
test.afterAll(removeRecordData)

function watchAddresses(page) {
  const addresses = []
  page.on('request', (request) => addresses.push(request.url()))
  page.on('framenavigated', (frame) => addresses.push(frame.url()))

  return () =>
    addresses.filter((address) => patientData.test(decodeURI(address)))
}

function searchBox(page) {
  return page.getByRole('searchbox', { name: 'Procurar por nome ou telemóvel' })
}

function listRows(page) {
  return page
    .getByRole('list', { name: 'Lista de pacientes' })
    .getByRole('link')
}

function appointmentRows(page, group) {
  return page.getByRole('region', { name: group }).getByRole('link')
}

async function openRecord(page, { fullName }) {
  await page.goto('/gestao/pacientes')
  await searchBox(page).fill(fullName)
  await expect(listRows(page)).toHaveCount(1)
  await listRows(page).click()
  await expect(pageHeading(page, fullName)).toBeVisible()
}

async function expectNoSidewaysScroll(page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
}

async function signOut(page) {
  const menuButton = page.getByRole('button', { name: 'Menu', exact: true })

  if (await menuButton.isVisible()) await menuButton.click()
  await page.getByRole('button', { name: 'Sair', exact: true }).click()
}

for (const profile of ['admin', 'reception']) {
  test(`${profile} goes from the list to the whole record and back to the search`, async ({
    page,
  }) => {
    await signInAsDemo(page, profile)
    const addressesWithPatientData = watchAddresses(page)
    await openRecord(page, patient)
    await expect(page).toHaveURL(/\/gestao\/pacientes\/[0-9a-f-]{36}$/)
    await expect(page).toHaveTitle('Paciente | Tempo Fisioterapia')

    const contacts = page.getByRole('region', { name: 'Contactos' })
    await expect(
      contacts.getByRole('link', { name: '936 000 401' }),
    ).toHaveAttribute('href', 'tel:+351936000401')
    await expect(
      contacts.getByRole('link', { name: patient.email }),
    ).toHaveAttribute('href', `mailto:${patient.email}`)
    await expect(contacts).toContainText(patient.nif)
    await expect(
      page.getByRole('region', { name: 'Nota interna' }),
    ).toContainText(patient.note)

    await expect(appointmentRows(page, 'Próximas consultas')).toHaveText([
      /13 de abril de 2032.*10:00–10:45.*Joana Sarmento.*Confirmada/,
      /11 de maio de 2032.*Cancelada/,
    ])
    await expect(appointmentRows(page, 'Consultas anteriores')).toHaveText([
      /11 de junho de 2019.*Por registar/,
      /14 de maio de 2019.*Cancelada/,
      /9 de abril de 2019.*Faltou/,
      /12 de março de 2019.*Concluída/,
    ])
    await expectNoSidewaysScroll(page)

    await page.getByRole('link', { name: 'Voltar aos pacientes' }).click()
    await expect(searchBox(page)).toHaveValue(patient.fullName)
    await expect(listRows(page)).toHaveCount(1)
    expect(addressesWithPatientData()).toEqual([])
  })
}

test('an appointment opens in the agenda, and back returns to the record', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')
  await openRecord(page, patient)
  const recordAddress = page.url()

  await appointmentRows(page, 'Próximas consultas').first().click()
  await expect(page).toHaveURL(
    /\/gestao\/agenda\?dia=2032-04-13&consulta=[0-9a-f-]{36}$/,
  )
  await expect(
    page.getByRole('dialog', { name: patient.fullName }),
  ).toBeVisible()

  await page.goBack()
  await expect(pageHeading(page, patient.fullName)).toBeVisible()
  await expect(page).toHaveURL(recordAddress)
})

test('a long history says how many there are and keeps them all after coming back', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')
  await openRecord(page, regular)
  const rows = appointmentRows(page, 'Consultas anteriores')

  await expect(page.getByText('A mostrar 10 de 12 consultas.')).toBeVisible()
  await expect(rows).toHaveCount(10)
  await page.getByRole('button', { name: 'Mostrar as 12 consultas' }).click()
  await expect(rows).toHaveCount(12)
  await expect(rows.nth(10)).toBeFocused()

  await rows.nth(11).click()
  await expect(
    page.getByRole('dialog', { name: regular.fullName }),
  ).toBeVisible()
  await page.goBack()
  await expect(rows).toHaveCount(12)

  await page.getByRole('link', { name: 'Voltar aos pacientes' }).click()
  await expect(searchBox(page)).toHaveValue(regular.fullName)
})

test('a patient with nothing on file is described in words', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')
  await openRecord(page, newcomer)

  for (const text of [
    'Sem email',
    'Sem NIF',
    'Sem nota interna.',
    'Sem próximas consultas.',
    'Sem consultas anteriores.',
  ]) {
    await expect(page.getByText(text, { exact: true })).toBeVisible()
  }
})

test('an unknown patient is said to be unknown, with a way to the list', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')

  for (const id of [unknownPatient, 'paciente-de-teste']) {
    await page.goto(`/gestao/pacientes/${id}`)
    await expect(pageHeading(page, 'Paciente não encontrado')).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Tentar de novo' }),
    ).toHaveCount(0)
  }

  await page.getByRole('link', { name: 'Voltar aos pacientes' }).click()
  await expect(pageHeading(page, 'Pacientes')).toBeVisible()
})

test('after signing out, back does not show the record again', async ({
  page,
}) => {
  await signInAsDemo(page, 'reception')
  await openRecord(page, patient)

  await signOut(page)
  await expect(pageHeading(page, 'Entrar na gestão')).toBeVisible()
  await page.goBack()

  await expect(pageHeading(page, 'Entrar na gestão')).toBeVisible()
  await expect(page.getByText(patient.fullName)).toHaveCount(0)
})
