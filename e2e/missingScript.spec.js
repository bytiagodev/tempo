import { expect, test } from '@playwright/test'

const entryScript = /\/assets\/index-[^/]+\.js$/
const failureTitle = 'Não foi possível mostrar a página'

const missingAnswers = {
  'the page in its place': {
    status: 200,
    contentType: 'text/html',
    body: '<!doctype html>',
  },
  'not found': { status: 404, contentType: 'text/plain', body: 'Not found' },
}

for (const [description, answer] of Object.entries(missingAnswers)) {
  test(`a script answered with ${description} once does not leave the page blank`, async ({
    page,
  }) => {
    let pagesOpened = 0
    page.on('request', (request) => {
      if (request.isNavigationRequest()) pagesOpened += 1
    })
    await page.route(entryScript, (route) =>
      pagesOpened === 1 ? route.fulfill(answer) : route.continue(),
    )

    await page.goto('/a-clinica')

    await expect(page).toHaveTitle(/A clínica/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(pagesOpened).toBe(2)
  })
}

test('a script that stays missing is said, without reloading forever', async ({
  page,
}) => {
  let isMissing = true
  let pagesOpened = 0
  page.on('request', (request) => {
    if (request.isNavigationRequest()) pagesOpened += 1
  })
  await page.route(entryScript, (route) =>
    isMissing ? route.fulfill(missingAnswers['not found']) : route.continue(),
  )

  await page.goto('/a-clinica')

  await expect(page.getByRole('heading', { name: failureTitle })).toBeVisible()
  await page.waitForTimeout(3000)
  expect(pagesOpened).toBe(2)

  isMissing = false
  await page.getByRole('button', { name: 'Tentar de novo' }).click()

  await expect(page).toHaveTitle(/A clínica/)
  await expect(page.getByRole('heading', { name: failureTitle })).toHaveCount(0)
})
