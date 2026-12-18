import { describe, expect, it } from 'vitest'
import {
  backofficePages,
  canOpenPage,
  isStaffRole,
  pagesForRole,
  staffRoles,
} from '@/lib/backofficeAccess'

describe('canOpenPage', () => {
  it('lets the admin open every page', () => {
    for (const page of backofficePages) {
      expect(canOpenPage(staffRoles.admin, page)).toBe(true)
    }
  })

  it('keeps horario and servicos from reception', () => {
    expect(canOpenPage(staffRoles.reception, 'horario')).toBe(false)
    expect(canOpenPage(staffRoles.reception, 'servicos')).toBe(false)
  })

  it('lets reception open the other four pages', () => {
    for (const page of ['painel', 'agenda', 'pacientes', 'ausencias']) {
      expect(canOpenPage(staffRoles.reception, page)).toBe(true)
    }
  })

  it('refuses an unknown role, no role and an unknown page', () => {
    expect(canOpenPage('owner', 'painel')).toBe(false)
    expect(canOpenPage(undefined, 'painel')).toBe(false)
    expect(canOpenPage(null, 'agenda')).toBe(false)
    expect(canOpenPage(staffRoles.admin, 'definicoes')).toBe(false)
  })
})

describe('pagesForRole', () => {
  it('lists every page for the admin, in menu order', () => {
    expect(pagesForRole(staffRoles.admin)).toEqual([
      'painel',
      'agenda',
      'pacientes',
      'horario',
      'ausencias',
      'servicos',
    ])
  })

  it('lists four pages for reception and none for anyone else', () => {
    expect(pagesForRole(staffRoles.reception)).toEqual([
      'painel',
      'agenda',
      'pacientes',
      'ausencias',
    ])
    expect(pagesForRole('visitor')).toEqual([])
  })
})

describe('isStaffRole', () => {
  it('knows the two database roles only', () => {
    expect(isStaffRole('admin')).toBe(true)
    expect(isStaffRole('rececao')).toBe(true)
    expect(isStaffRole('reception')).toBe(false)
    expect(isStaffRole(undefined)).toBe(false)
  })
})
