import { createBrowserRouter } from 'react-router'
import { HomePage } from '@/pages/public/HomePage'
import { PublicLayout } from '@/pages/public/PublicLayout'
import { ChronicPainPage } from '@/pages/public/ChronicPainPage'
import { ClinicPage } from '@/pages/public/ClinicPage'
import { fetchHomeData } from '@/lib/homeData'
import { giveCurrentHistoryEntryAKey } from '@/lib/historyEntryKey'
import { redirectToClinicPage } from '@/lib/legacyRedirects'
import { fetchActiveServices } from '@/lib/servicesData'
import {
  PricesContactFallback,
  PricesContactPage,
} from '@/pages/public/PricesContactPage'
import { SportsInjuriesPage } from '@/pages/public/SportsInjuriesPage'
import { BookingFallback } from '@/pages/booking/BookingFallback'
import { BackofficeLayout } from '@/pages/backoffice/BackofficeLayout'
import { DashboardPage } from '@/pages/backoffice/DashboardPage'
import { AgendaPage } from '@/pages/backoffice/AgendaPage'
import { PatientPage } from '@/pages/backoffice/PatientPage'
import { WorkingHoursPage } from '@/pages/backoffice/WorkingHoursPage'
import { TimeOffPage } from '@/pages/backoffice/TimeOffPage'
import { ServicesPage } from '@/pages/backoffice/ServicesPage'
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
            HydrateFallback: BookingFallback,
            lazy: loadBookingRoute,
          },
          { path: 'marcar/confirmada', lazy: loadConfirmationRoute },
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
      { path: '/gestao/entrar', lazy: loadSignInRoute },
      { path: '/demo', lazy: loadDemoSignInRoute },
      { path: '/design-system', lazy: loadDesignSystemPage },
    ],
  },
])
