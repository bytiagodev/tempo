import { randomInt } from 'node:crypto'
import { expect } from '@playwright/test'
import { findPhysiotherapistId, findServiceId } from './database.js'

export const referencePattern = /^TP-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/
export const noPreferenceChoice = 'qualquer'
export const takenTimeMessage = 'Esta hora já não está livre. Escolha outra.'

export function inventPatient(fullName = 'Teste Automático') {
  return {
    fullName,
    phone: `92${String(randomInt(10_000_000)).padStart(7, '0')}`,
  }
}

export function stepHeading(page, name) {
  return page.getByRole('heading', { level: 2, name })
}

export function dayLinks(page) {
  return page.getByRole('link', { name: /horas? livres?$/ })
}

export function timeLinks(page) {
  return page.getByRole('link', { name: /^\d{2}:\d{2}$/ })
}

export function nameField(page) {
  return page.getByRole('textbox', { name: 'Nome de quem vem à consulta' })
}

export function phoneField(page) {
  return page.getByRole('textbox', { name: 'Telemóvel de contacto' })
}

export function sendButton(page) {
  return page.getByRole('button', { name: 'Marcar consulta' })
}

export function bookingAddress({
  serviceId,
  physiotherapistChoice,
  lisbonDay,
  time,
}) {
  const choices = {
    servico: serviceId,
    fisioterapeuta: physiotherapistChoice,
    dia: lisbonDay,
    hora: time,
  }
  const parameters = Object.entries(choices).filter(([, value]) => value)

  return `/marcar?${new URLSearchParams(parameters)}`
}

export async function fillDetails(page, { fullName, phone }) {
  await nameField(page).fill(fullName)
  await phoneField(page).fill(phone)
}

export async function openDetails(page, freeTime, patient) {
  await page.goto(bookingAddress(freeTime))
  await expect(stepHeading(page, 'Dados da marcação')).toBeVisible()
  await fillDetails(page, patient)
}

async function showAllDays(page) {
  const moreDaysButton = page.getByRole('button', { name: 'Ver mais dias' })
  if (await moreDaysButton.isVisible()) await moreDaysButton.click()
}

async function findLaterDays(page, choices) {
  await page.goto(bookingAddress(choices))
  await expect(stepHeading(page, 'Escolha o dia')).toBeVisible()
  await showAllDays(page)
  const addresses = await dayLinks(page).evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')),
  )

  return addresses
    .slice(1)
    .map((address) =>
      new URL(address, 'http://site.invalid').searchParams.get('dia'),
    )
}

async function readTimes(page, choices) {
  await page.goto(bookingAddress(choices))
  const heading = stepHeading(page, /^Escolha (a hora|o dia)$/)
  if ((await heading.innerText()) === 'Escolha o dia') return []

  return timeLinks(page).allInnerTexts()
}

export async function findFreeTimes(
  page,
  serviceName,
  timeCount,
  { minimumTimesPerDay = 1, physiotherapistChoice = noPreferenceChoice } = {},
) {
  const choices = {
    serviceId: findServiceId(serviceName),
    physiotherapistChoice,
  }
  const laterDays = await findLaterDays(page, choices)

  const freeTimes = []
  for (const lisbonDay of laterDays) {
    if (freeTimes.length === timeCount) break

    const times = await readTimes(page, { ...choices, lisbonDay })
    expect(times, `${lisbonDay} is listed with no free times`).not.toEqual([])
    if (times.length >= minimumTimesPerDay) {
      freeTimes.push({ ...choices, lisbonDay, time: times[0] })
    }
  }

  expect(
    freeTimes,
    `the stack offers fewer than ${timeCount} days with ${minimumTimesPerDay} or more free times`,
  ).toHaveLength(timeCount)

  return freeTimes
}

export async function findTimesFreeForAll(
  page,
  serviceName,
  physiotherapistNames,
  timeCount,
  { minimumTimesPerDay },
) {
  const serviceId = findServiceId(serviceName)
  const physiotherapistIds = physiotherapistNames.map(findPhysiotherapistId)
  const laterDays = await findLaterDays(page, {
    serviceId,
    physiotherapistChoice: noPreferenceChoice,
  })

  const freeTimes = []
  for (const lisbonDay of laterDays) {
    if (freeTimes.length === timeCount) break

    const timesOfEach = []
    for (const physiotherapistChoice of physiotherapistIds) {
      timesOfEach.push(
        await readTimes(page, { serviceId, physiotherapistChoice, lisbonDay }),
      )
    }
    const [firstTimes, ...otherTimes] = timesOfEach
    const sharedTimes = firstTimes.filter((time) =>
      otherTimes.every((times) => times.includes(time)),
    )
    if (sharedTimes.length >= minimumTimesPerDay) {
      freeTimes.push({
        serviceId,
        physiotherapistChoice: noPreferenceChoice,
        lisbonDay,
        time: sharedTimes[0],
      })
    }
  }

  expect(
    freeTimes,
    `the stack has fewer than ${timeCount} days with ${minimumTimesPerDay} or more times free for ${physiotherapistNames.join(' and ')}`,
  ).toHaveLength(timeCount)

  return freeTimes
}
