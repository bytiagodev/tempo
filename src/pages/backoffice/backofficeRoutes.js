import {
  createBackofficeGuard,
  loadStaff,
  requirePageAccess,
} from '@/lib/backofficeGuard'
import { BackofficeFallback } from '@/pages/backoffice/BackofficeFallback'

async function loadLayout() {
  return (await import('@/pages/backoffice/BackofficeLayout')).BackofficeLayout
}

async function loadAccessError() {
  return (await import('@/pages/backoffice/BackofficeAccessError'))
    .BackofficeAccessError
}

async function loadDashboardPage() {
  return (await import('@/pages/backoffice/DashboardPage')).DashboardPage
}

async function loadAgendaPage() {
  return (await import('@/pages/backoffice/AgendaPage')).AgendaPage
}

async function loadPatientPage() {
  return (await import('@/pages/backoffice/PatientPage')).PatientPage
}

async function loadTimeOffPage() {
  return (await import('@/pages/backoffice/TimeOffPage')).TimeOffPage
}

async function loadWorkingHoursPage() {
  return (await import('@/pages/backoffice/WorkingHoursPage')).WorkingHoursPage
}

async function loadServicesPage() {
  return (await import('@/pages/backoffice/ServicesPage')).ServicesPage
}

async function loadNotFoundPage() {
  return (await import('@/pages/backoffice/BackofficeNotFoundPage'))
    .BackofficeNotFoundPage
}

function pageRoute(route, loadComponent, loader) {
  const lazy = { Component: loadComponent }
  if (loader) lazy.loader = async () => loader

  return { ...route, lazy }
}

function adminOnlyRoute(path, page, loadComponent) {
  return pageRoute(
    { path, middleware: [requirePageAccess(page)] },
    loadComponent,
  )
}

function reloadsUnlessNothingWasSaved({ actionStatus }) {
  return !(actionStatus >= 500)
}

export function createBackofficeRoutes(
  readStaffSession,
  loadDashboard,
  loadAgenda,
) {
  return {
    path: '/gestao',
    middleware: [createBackofficeGuard(readStaffSession)],
    loader: loadStaff,
    shouldRevalidate: reloadsUnlessNothingWasSaved,
    HydrateFallback: BackofficeFallback,
    lazy: { Component: loadLayout, ErrorBoundary: loadAccessError },
    children: [
      pageRoute({ index: true }, loadDashboardPage, loadDashboard),
      pageRoute({ path: 'agenda' }, loadAgendaPage, loadAgenda),
      pageRoute({ path: 'pacientes' }, loadPatientPage),
      pageRoute({ path: 'pacientes/:id' }, loadPatientPage),
      adminOnlyRoute('horario', 'horario', loadWorkingHoursPage),
      pageRoute({ path: 'ausencias' }, loadTimeOffPage),
      adminOnlyRoute('servicos', 'servicos', loadServicesPage),
      pageRoute({ path: '*' }, loadNotFoundPage),
    ],
  }
}
