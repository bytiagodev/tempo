import {
  createBackofficeGuard,
  loadStaff,
  requirePageAccess,
} from '@/lib/backofficeGuard'
import { AgendaPage } from '@/pages/backoffice/AgendaPage'
import { BackofficeAccessError } from '@/pages/backoffice/BackofficeAccessError'
import { BackofficeLayout } from '@/pages/backoffice/BackofficeLayout'
import { DashboardPage } from '@/pages/backoffice/DashboardPage'
import { PatientPage } from '@/pages/backoffice/PatientPage'
import { ServicesPage } from '@/pages/backoffice/ServicesPage'
import { TimeOffPage } from '@/pages/backoffice/TimeOffPage'
import { WorkingHoursPage } from '@/pages/backoffice/WorkingHoursPage'

function adminOnlyRoute(path, page, Component) {
  return {
    path,
    middleware: [requirePageAccess(page)],
    ErrorBoundary: BackofficeAccessError,
    Component,
  }
}

export function createBackofficeRoutes(readStaffSession) {
  return {
    path: '/gestao',
    middleware: [createBackofficeGuard(readStaffSession)],
    loader: loadStaff,
    shouldRevalidate: () => true,
    ErrorBoundary: BackofficeAccessError,
    Component: BackofficeLayout,
    children: [
      { index: true, Component: DashboardPage },
      { path: 'agenda', Component: AgendaPage },
      { path: 'pacientes', Component: PatientPage },
      { path: 'pacientes/:id', Component: PatientPage },
      adminOnlyRoute('horario', 'horario', WorkingHoursPage),
      { path: 'ausencias', Component: TimeOffPage },
      adminOnlyRoute('servicos', 'servicos', ServicesPage),
    ],
  }
}
