export const staffRoles = { admin: 'admin', reception: 'rececao' }

export const backofficePages = [
  'painel',
  'agenda',
  'pacientes',
  'horario',
  'ausencias',
  'servicos',
]

const adminOnlyPages = ['horario', 'servicos']

export function isStaffRole(role) {
  return Object.values(staffRoles).includes(role)
}

export function canOpenPage(role, page) {
  if (!isStaffRole(role) || !backofficePages.includes(page)) return false

  return role === staffRoles.admin || !adminOnlyPages.includes(page)
}

export function pagesForRole(role) {
  return backofficePages.filter((page) => canOpenPage(role, page))
}
