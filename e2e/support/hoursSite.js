import { expect } from '@playwright/test'
import { lisbonWeekday } from '../../src/lib/time.js'
import { weekdays } from '../../src/lib/workingHours.js'
import {
  bookingAddress,
  findFreeTimes,
  stepHeading,
  timeLinks,
} from './bookingSite.js'

export const sessionServiceName = 'Sessão de fisioterapia'

export function weekdayNameOf(lisbonDay) {
  return weekdays[lisbonWeekday(lisbonDay) - 1].name
}

export async function findBusyFreeDay(page, physiotherapistId) {
  const [{ serviceId, lisbonDay }] = await findFreeTimes(
    page,
    sessionServiceName,
    1,
    { minimumTimesPerDay: 4, physiotherapistChoice: physiotherapistId },
  )
  const choices = {
    serviceId,
    physiotherapistChoice: physiotherapistId,
    lisbonDay,
  }
  await page.goto(bookingAddress(choices))
  await expect(stepHeading(page, 'Escolha a hora')).toBeVisible()

  return { choices, times: await timeLinks(page).allInnerTexts() }
}

export async function openDayList(page, { serviceId, physiotherapistChoice }) {
  await page.goto(bookingAddress({ serviceId, physiotherapistChoice }))
  await expect(stepHeading(page, 'Escolha o dia')).toBeVisible()
  const moreDaysButton = page.getByRole('button', { name: 'Ver mais dias' })
  if (await moreDaysButton.isVisible()) await moreDaysButton.click()
}

export function linkToDay(page, lisbonDay) {
  return page.locator(`a[href*="dia=${lisbonDay}"]`)
}
