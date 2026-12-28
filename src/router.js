import { createBrowserRouter, redirect } from 'react-router'
import { HomePage } from '@/pages/public/HomePage'
import { PublicLayout } from '@/pages/public/PublicLayout'
import { ChronicPainPage } from '@/pages/public/ChronicPainPage'
import { ClinicPage } from '@/pages/public/ClinicPage'
import { agendaPath } from '@/lib/agendaAddress'
import { fetchAgendaRows } from '@/lib/agendaData'
import { createAgendaLoader } from '@/lib/agendaLoader'
import {
  appointmentStatusPath,
  createAppointmentStatusAction,
} from '@/lib/appointmentStatusAction'
import { changeAppointmentStatus } from '@/lib/appointmentStatusRequest'
import { fetchDashboardRows } from '@/lib/dashboardData'
import { createDashboardLoader } from '@/lib/dashboardLoader'
import {
  createDeskBookingAction,
  createPatientSearchAction,
  deskBookingPath,
  patientSearchPath,
} from '@/lib/deskBookingAction'
import { createDeskBookingLoader, deskTimesPath } from '@/lib/deskBookingLoader'
import {
  bookFromDesk,
  fetchDeskBookingRows,
  searchPatients,
} from '@/lib/deskBookingRequest'
import { fetchHomeData } from '@/lib/homeData'
import { OpeningHoursRoute } from '@/components/OpeningHoursRoute'
import { giveCurrentHistoryEntryAKey } from '@/lib/historyEntryKey'
import { fetchOpeningHourRows } from '@/lib/openingHoursData'
import {
  createOpeningHoursLoader,
  openingHoursPath,
} from '@/lib/openingHoursLoader'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'
import { patientListRequestPath } from '@/lib/patientList'
import { createPatientListAction } from '@/lib/patientListAction'
import { patientListMemory } from '@/lib/patientListMemory'
import { fetchPatientPage } from '@/lib/patientListRequest'
import {
  fetchPatientDetails,
  fetchPatientRecord,
} from '@/lib/patientRecordData'
import {
  createPatientDetailsLoader,
  createPatientRecordLoader,
} from '@/lib/patientRecordLoader'
import {
  createPatientSaveAction,
  patientSavePath,
} from '@/lib/patientSaveAction'
import { savePatient } from '@/lib/patientSaveRequest'
import {
  createMoveAppointmentAction,
  moveAppointmentPath,
} from '@/lib/moveAppointmentAction'
import { createMoveAppointmentLoader } from '@/lib/moveAppointmentLoader'
import { fetchAppointment, moveAppointment } from '@/lib/moveAppointmentRequest'
import { redirectToClinicPage } from '@/lib/legacyRedirects'
import { fetchActivePhysiotherapists } from '@/lib/physiotherapistsData'
import {
  createWorkingHoursSaveAction,
  workingHoursSavePath,
} from '@/lib/workingHoursAction'
import { fetchWorkingHours } from '@/lib/workingHoursData'
import { createWorkingHoursLoader } from '@/lib/workingHoursLoader'
import { saveWorkingHours } from '@/lib/workingHoursRequest'
import {
  addTimeOffPath,
  createTimeOffAction,
  removeTimeOffPath,
} from '@/lib/timeOffAction'
import {
  fetchEveryPhysiotherapist,
  fetchTimeOffEndingAfter,
} from '@/lib/timeOffData'
import { createTimeOffLoader } from '@/lib/timeOffLoader'
import { addTimeOff, removeTimeOff } from '@/lib/timeOffRequest'
import { createServiceSaveAction, serviceSavePath } from '@/lib/serviceAction'
import { saveService } from '@/lib/serviceRequest'
import { fetchActiveServices, fetchEveryService } from '@/lib/servicesData'
import { createServicesLoader } from '@/lib/servicesLoader'
import {
  PricesContactFallback,
  PricesContactPage,
} from '@/pages/public/PricesContactPage'
import { SportsInjuriesPage } from '@/pages/public/SportsInjuriesPage'
import { BookingFallback } from '@/pages/booking/BookingFallback'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'
import { signOutPath } from '@/lib/signOutAction'
import { readStaffSession } from '@/lib/staffSession'
import { BackofficeFallback } from '@/pages/backoffice/BackofficeFallback'
import { NotFoundPage } from '@/pages/public/NotFoundPage'
import { ErrorPage } from '@/pages/ErrorPage'
import { RootLayout } from '@/pages/RootLayout'

async function loadDesignSystemPage() {
  const { DesignSystemPage } = await import('@/pages/DesignSystemPage')
  return { Component: DesignSystemPage }
}

function loadHome() {
  return { homeData: fetchHomeData(new Date()) }
}

function loadSportsInjuries() {
  return { firstVisitData: fetchHomeData(new Date()) }
}

async function loadPrices() {
  try {
    return { services: await fetchActiveServices() }
  } catch {
    return { services: null }
  }
}

function loadBookingRoute() {
  return import('@/pages/booking/bookingRoute')
}

function loadConfirmationRoute() {
  return import('@/pages/booking/confirmationRoute')
}

function loadSignInRoute() {
  return import('@/pages/backoffice/signInRoute')
}

function loadDemoSignInRoute() {
  return import('@/pages/backoffice/demoSignInRoute')
}

function loadSignOutRoute() {
  return import('@/pages/backoffice/signOutRoute')
}

function goToAgenda() {
  return redirect(agendaPath())
}

const loadDeskBooking = createDeskBookingLoader(fetchDeskBookingRows)

giveCurrentHistoryEntryAKey()

export const router = createBrowserRouter(
  [
    {
      Component: RootLayout,
      ErrorBoundary: ErrorPage,
      children: [
        {
          Component: OpeningHoursRoute,
          children: [
            {
              Component: PublicLayout,
              children: [
                { index: true, Component: HomePage, loader: loadHome },
                {
                  path: 'lesoes-desportivas',
                  Component: SportsInjuriesPage,
                  loader: loadSportsInjuries,
                },
                { path: 'dor-cronica', Component: ChronicPainPage },
                { path: 'a-clinica', Component: ClinicPage },
                { path: 'a-joana', loader: redirectToClinicPage },
                {
                  path: 'precos-e-contactos',
                  Component: PricesContactPage,
                  HydrateFallback: PricesContactFallback,
                  loader: loadPrices,
                },
                {
                  path: 'marcar',
                  HydrateFallback: BookingFallback,
                  lazy: loadBookingRoute,
                },
                { path: 'marcar/confirmada', lazy: loadConfirmationRoute },
                { path: '*', Component: NotFoundPage },
              ],
            },
            { path: '/design-system', lazy: loadDesignSystemPage },
          ],
        },
        {
          path: openingHoursPath,
          loader: createOpeningHoursLoader(fetchOpeningHourRows),
          shouldRevalidate: () => false,
        },
        createBackofficeRoutes(
          readStaffSession,
          createDashboardLoader(fetchDashboardRows),
          createAgendaLoader(fetchAgendaRows),
          loadDeskBooking,
          createMoveAppointmentLoader(fetchAppointment, fetchDeskBookingRows),
          patientListMemory,
          createPatientRecordLoader(fetchPatientRecord),
          createPatientDetailsLoader(fetchPatientDetails),
          createWorkingHoursLoader(
            fetchActivePhysiotherapists,
            fetchWorkingHours,
          ),
          createTimeOffLoader(
            fetchEveryPhysiotherapist,
            fetchTimeOffEndingAfter,
          ),
          createServicesLoader(fetchEveryService),
        ),
        {
          path: '/gestao/entrar',
          HydrateFallback: BackofficeFallback,
          lazy: loadSignInRoute,
        },
        {
          path: '/demo',
          HydrateFallback: BackofficeFallback,
          lazy: loadDemoSignInRoute,
        },
        {
          path: signOutPath,
          HydrateFallback: BackofficeFallback,
          lazy: loadSignOutRoute,
        },
        {
          path: appointmentStatusPath,
          loader: goToAgenda,
          action: createAppointmentStatusAction(changeAppointmentStatus),
        },
        {
          path: patientSearchPath,
          loader: goToAgenda,
          action: createPatientSearchAction(searchPatients),
        },
        {
          path: patientListRequestPath,
          loader: goToAgenda,
          action: createPatientListAction(fetchPatientPage),
        },
        {
          path: patientSavePath,
          loader: goToAgenda,
          action: createPatientSaveAction(savePatient),
        },
        {
          path: workingHoursSavePath,
          loader: goToAgenda,
          action: createWorkingHoursSaveAction(saveWorkingHours),
        },
        {
          path: serviceSavePath,
          loader: goToAgenda,
          action: createServiceSaveAction(saveService),
        },
        {
          path: addTimeOffPath,
          loader: goToAgenda,
          action: createTimeOffAction(addTimeOff),
        },
        {
          path: removeTimeOffPath,
          loader: goToAgenda,
          action: createTimeOffAction(removeTimeOff),
        },
        {
          path: deskBookingPath,
          loader: goToAgenda,
          action: createDeskBookingAction(bookFromDesk),
        },
        {
          path: moveAppointmentPath,
          loader: goToAgenda,
          action: createMoveAppointmentAction(moveAppointment),
        },
        {
          path: deskTimesPath,
          loader: loadDeskBooking,
          shouldRevalidate: () => false,
        },
      ],
    },
  ],
  { dataStrategy: loadNeededRoutes },
)
