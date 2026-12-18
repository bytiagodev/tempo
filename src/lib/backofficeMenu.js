import { pagesForRole } from '@/lib/backofficeAccess'
import { backofficePath } from '@/lib/returnAddress'

const pageLabels = {
  painel: 'Painel',
  agenda: 'Agenda',
  pacientes: 'Pacientes',
  ausencias: 'Ausências',
  horario: 'Horário',
  servicos: 'Serviços',
}

function pagePath(page) {
  return page === 'painel' ? backofficePath : `${backofficePath}/${page}`
}

export function menuEntriesForRole(role) {
  return pagesForRole(role).map((page) => ({
    page,
    label: pageLabels[page],
    path: pagePath(page),
  }))
}
