import { describe, expect, it } from 'vitest'
import { menuEntriesForRole } from '@/lib/backofficeMenu'

function labelsFor(role) {
  return menuEntriesForRole(role).map((entry) => entry.label)
}

describe('menuEntriesForRole', () => {
  it('lists every page for the admin, in the menu order', () => {
    expect(labelsFor('admin')).toEqual([
      'Painel',
      'Agenda',
      'Pacientes',
      'Ausências',
      'Horário',
      'Serviços',
    ])
  })

  it('leaves Horário and Serviços out for reception', () => {
    expect(labelsFor('rececao')).toEqual([
      'Painel',
      'Agenda',
      'Pacientes',
      'Ausências',
    ])
  })

  it('gives no entries to anyone else', () => {
    expect(labelsFor('visitor')).toEqual([])
    expect(labelsFor(undefined)).toEqual([])
  })

  it('points the Painel at /gestao and every other page below it', () => {
    expect(menuEntriesForRole('admin').map((entry) => entry.path)).toEqual([
      '/gestao',
      '/gestao/agenda',
      '/gestao/pacientes',
      '/gestao/ausencias',
      '/gestao/horario',
      '/gestao/servicos',
    ])
  })
})
