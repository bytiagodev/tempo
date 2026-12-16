import { practice } from '@/lib/practice'

export function buildPageTitle(pageName) {
  return `${pageName} | ${practice.name}`
}
