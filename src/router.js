import { createBrowserRouter } from 'react-router'
import { HomePage } from '@/pages/public/HomePage'
import { PublicLayout } from '@/pages/public/PublicLayout'
import { ChronicPainPage } from '@/pages/public/ChronicPainPage'
import { JoanaPage } from '@/pages/public/JoanaPage'
import { PricesContactPage } from '@/pages/public/PricesContactPage'
import { SportsInjuriesPage } from '@/pages/public/SportsInjuriesPage'
import { BookingPage } from '@/pages/booking/BookingPage'

export const router = createBrowserRouter([
  {
    Component: PublicLayout,
    children: [
      { index: true, Component: HomePage },
      { path: 'lesoes-desportivas', Component: SportsInjuriesPage },
      { path: 'dor-cronica', Component: ChronicPainPage },
      { path: 'a-joana', Component: JoanaPage },
      { path: 'precos-e-contactos', Component: PricesContactPage },
      { path: 'marcar', Component: BookingPage },
    ],
  },
])
