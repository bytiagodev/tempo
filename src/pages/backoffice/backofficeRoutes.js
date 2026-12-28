import {
  createBackofficeGuard,
  loadStaff,
  requirePageAccess,
} from '@/lib/backofficeGuard'
import { keepsThePage } from '@/lib/deskBookingAction'
import { patientListPagePath } from '@/lib/patientList'
import { createPatientListMemory } from '@/lib/patientListMemory'
import {
  createPatientDetailsLoader,
  createPatientRecordLoader,
} from '@/lib/patientRecordLoader'
import { createServicesLoader } from '@/lib/servicesLoader'
import { createTimeOffLoader } from '@/lib/timeOffLoader'
import { createWorkingHoursLoader } from '@/lib/workingHoursLoader'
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

async function loadPatientListPage() {
  return (await import('@/pages/backoffice/PatientListPage')).PatientListPage
}

async function loadPatientPage() {
  return (await import('@/pages/backoffice/PatientPage')).PatientPage
}

async function loadNewPatientPage() {
  return (await import('@/pages/backoffice/NewPatientPage')).NewPatientPage
}

async function loadEditPatientPage() {
  return (await import('@/pages/backoffice/EditPatientPage')).EditPatientPage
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

function adminOnlyRoute(path, page, loadComponent, loader) {
  return pageRoute(
    {
      path,
      middleware: [requirePageAccess(page)],
      shouldRevalidate: reloadsWhenNeeded,
    },
    loadComponent,
    loader,
  )
}

function changesOnlyThePatientView({ formAction, currentUrl, nextUrl }) {
  return (
    !formAction &&
    currentUrl.pathname.startsWith(patientListPagePath) &&
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.search !== nextUrl.search
  )
}

function reloadsWhenNeeded(change) {
  return !(
    change.actionStatus >= 500 ||
    keepsThePage(change) ||
    changesOnlyThePatientView(change)
  )
}

function patientListRoute(memory) {
  return pageRoute(
    { path: 'pacientes', shouldRevalidate: () => false },
    loadPatientListPage,
    () => ({ memory }),
  )
}

export function createBackofficeRoutes(
  readStaffSession,
  loadDashboard,
  loadAgenda,
  loadDeskBooking,
  loadMoveAppointment,
  patientListMemory = createPatientListMemory(),
  loadPatientRecord = createPatientRecordLoader(async () => null),
  loadPatientDetails = createPatientDetailsLoader(async () => null),
  loadWorkingHours = createWorkingHoursLoader(
    async () => [],
    async () => [],
  ),
  loadTimeOff = createTimeOffLoader(
    async () => [],
    async () => [],
  ),
  loadServices = createServicesLoader(async () => []),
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
      patientListRoute(patientListMemory),
      pageRoute({ path: 'pacientes/novo' }, loadNewPatientPage),
      pageRoute(
        { path: 'pacientes/:id', shouldRevalidate: reloadsWhenNeeded },
        loadPatientPage,
        loadPatientRecord,
      ),
      pageRoute(
        { path: 'pacientes/:id/editar', shouldRevalidate: reloadsWhenNeeded },
        loadEditPatientPage,
        loadPatientDetails,
      ),
      adminOnlyRoute(
        'horario',
        'horario',
        loadWorkingHoursPage,
        loadWorkingHours,
      ),
      pageRoute(
        { path: 'ausencias', shouldRevalidate: reloadsWhenNeeded },
        loadTimeOffPage,
        loadTimeOff,
      ),
      adminOnlyRoute('servicos', 'servicos', loadServicesPage, loadServices),
      pageRoute({ path: '*' }, loadNotFoundPage),
    ],
  }
}
