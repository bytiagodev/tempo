import { createBrowserRouter } from 'react-router'
import { HomePage } from '@/pages/public/HomePage'
import { PublicLayout } from '@/pages/public/PublicLayout'
import { ChronicPainPage } from '@/pages/public/ChronicPainPage'
import { ClinicPage } from '@/pages/public/ClinicPage'
import { fetchAvailability } from '@/lib/availabilityData'
import { fetchHomeData } from '@/lib/homeData'
import { giveCurrentHistoryEntryAKey } from '@/lib/historyEntryKey'
import { redirectToClinicPage } from '@/lib/legacyRedirects'
import { fetchActiveServices, fetchBookableServices } from '@/lib/servicesData'
import {
  PricesContactFallback,
  PricesContactPage,
} from '@/pages/public/PricesContactPage'
import { SportsInjuriesPage } from '@/pages/public/SportsInjuriesPage'
import { BookingFallback, BookingPage } from '@/pages/booking/BookingPage'
import { BookingConfirmationPage } from '@/pages/booking/BookingConfirmationPage'
import { bookAppointment } from '@/lib/bookingRequest'
import { shouldReloadBooking } from '@/lib/bookingRevalidation'
import { BackofficeLayout } from '@/pages/backoffice/BackofficeLayout'
import { DashboardPage } from '@/pages/backoffice/DashboardPage'
import { AgendaPage } from '@/pages/backoffice/AgendaPage'
import { PatientPage } from '@/pages/backoffice/PatientPage'
import { WorkingHoursPage } from '@/pages/backoffice/WorkingHoursPage'
import { TimeOffPage } from '@/pages/backoffice/TimeOffPage'
import { ServicesPage } from '@/pages/backoffice/ServicesPage'
import { SignInPage } from '@/pages/backoffice/SignInPage'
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

async function loadBooking() {
  const now = new Date()

  try {
    const [services, availability] = await Promise.all([
      fetchBookableServices(),
      fetchAvailability(now),
    ])

    return { booking: { now, services, ...availability } }
  } catch {
    return { booking: null }
  }
}

async function submitBooking({ request }) {
  return bookAppointment(await request.json())
}

giveCurrentHistoryEntryAKey()

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    ErrorBoundary: ErrorPage,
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
            Component: BookingPage,
            HydrateFallback: BookingFallback,
            loader: loadBooking,
            action: submitBooking,
            shouldRevalidate: shouldReloadBooking,
          },
          { path: 'marcar/confirmada', Component: BookingConfirmationPage },
          { path: '*', Component: NotFoundPage },
        ],
      },
      {
        path: '/gestao',
        Component: BackofficeLayout,
        children: [
          { index: true, Component: DashboardPage },
          { path: 'agenda', Component: AgendaPage },
          { path: 'pacientes', Component: PatientPage },
          { path: 'pacientes/:id', Component: PatientPage },
          { path: 'horario', Component: WorkingHoursPage },
          { path: 'ausencias', Component: TimeOffPage },
          { path: 'servicos', Component: ServicesPage },
        ],
      },
      { path: '/gestao/entrar', Component: SignInPage },
      { path: '/design-system', lazy: loadDesignSystemPage },
    ],
  },
])
