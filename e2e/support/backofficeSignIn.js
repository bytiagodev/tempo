import { expect } from '@playwright/test'

export const signInHeadingName = 'Entrar na gestão'
export const wrongDetailsMessage = 'Email ou palavra-passe incorretos.'
export const demoButtonNames = {
  admin: 'Entrar como Joana',
  reception: 'Entrar como receção',
}

export function pageHeading(page, name) {
  return page.getByRole('heading', { level: 1, name })
}

export function signInHeading(page) {
  return pageHeading(page, signInHeadingName)
}

export function sidebarMenu(page) {
  return page.getByRole('navigation', { name: 'Gestão' })
}

export async function signInAsDemo(page, profile) {
  await page.goto('/demo')
  await page.getByRole('button', { name: demoButtonNames[profile] }).click()
  await expect(pageHeading(page, 'Painel')).toBeVisible()
}

export async function signInWithForm(page, { email, password }) {
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Palavra-passe', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
}
