import {
  createBackofficeGuard,
  loadStaff,
  requirePageAccess,
} from '@/lib/backofficeGuard'
import { keepsThePage } from '@/lib/deskBookingAction'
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

async function loadNewAppointmentPage() {
  return (await import('@/pages/backoffice/NewAppointmentPage'))
    .NewAppointmentPage
}

async function loadMoveAppointmentPage() {
  return (await import('@/pages/backoffice/MoveAppointmentPage'))
    .MoveAppointmentPage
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

function reloadsWhenNeeded(change) {
  return !(change.actionStatus >= 500 || keepsThePage(change))
}

export function createBackofficeRoutes(
  readStaffSession,
  loadDashboard,
  loadAgenda,
  loadDeskBooking,
  loadMoveAppointment,
) {
  return {
    path: '/gestao',
    middleware: [createBackofficeGuard(readStaffSession)],
    loader: loadStaff,
    shouldRevalidate: reloadsWhenNeeded,
    HydrateFallback: BackofficeFallback,
    lazy: { Component: loadLayout, ErrorBoundary: loadAccessError },
    children: [
      pageRoute({ index: true }, loadDashboardPage, loadDashboard),
      pageRoute({ path: 'agenda' }, loadAgendaPage, loadAgenda),
      pageRoute(
        { path: 'agenda/nova', shouldRevalidate: reloadsWhenNeeded },
        loadNewAppointmentPage,
        loadDeskBooking,
      ),
      pageRoute(
        { path: 'agenda/remarcar', shouldRevalidate: reloadsWhenNeeded },
        loadMoveAppointmentPage,
        loadMoveAppointment,
      ),
      pageRoute({ path: 'pacientes' }, loadPatientPage),
      pageRoute({ path: 'pacientes/:id' }, loadPatientPage),
      adminOnlyRoute('horario', 'horario', loadWorkingHoursPage),
      pageRoute({ path: 'ausencias' }, loadTimeOffPage),
      adminOnlyRoute('servicos', 'servicos', loadServicesPage),
      pageRoute({ path: '*' }, loadNotFoundPage),
    ],
  }
}
