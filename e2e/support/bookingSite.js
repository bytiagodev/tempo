import { randomInt } from 'node:crypto'
import { expect } from '@playwright/test'
import { findServiceId } from './database.js'

export const referencePattern = /^TP-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/
export const takenTimeMessage = 'Esta hora já não está livre. Escolha outra.'

export function inventPatient(fullName = 'Teste Automático') {
  return {
    fullName,
    phone: `96${String(randomInt(10_000_000)).padStart(7, '0')}`,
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

export function bookingAddress({ serviceId, lisbonDay, time }) {
  const choices = { servico: serviceId, dia: lisbonDay, hora: time }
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

async function findLaterDays(page, serviceId) {
  await page.goto(bookingAddress({ serviceId }))
  await expect(stepHeading(page, 'Escolha o dia')).toBeVisible()
  const addresses = await dayLinks(page).evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')),
  )

  return addresses
    .slice(1)
    .map((address) =>
      new URL(address, 'http://site.invalid').searchParams.get('dia'),
    )
}

export async function findFreeTimes(
  page,
  serviceName,
  timeCount,
  { minimumTimesPerDay = 1 } = {},
) {
  const serviceId = findServiceId(serviceName)
  const laterDays = await findLaterDays(page, serviceId)

  const freeTimes = []
  for (const lisbonDay of laterDays) {
    if (freeTimes.length === timeCount) break

    await page.goto(bookingAddress({ serviceId, lisbonDay }))
    await expect(stepHeading(page, 'Escolha a hora')).toBeVisible()
    const times = await timeLinks(page).allInnerTexts()
    if (times.length >= minimumTimesPerDay) {
      freeTimes.push({ serviceId, lisbonDay, time: times[0] })
    }
  }

  expect(
    freeTimes,
    `the stack offers fewer than ${timeCount} days with ${minimumTimesPerDay} or more free times`,
  ).toHaveLength(timeCount)

  return freeTimes
}
