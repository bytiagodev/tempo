import { createBrowserRouter } from 'react-router'
import { HomePage } from '@/pages/public/HomePage'
import { PublicLayout } from '@/pages/public/PublicLayout'

export const router = createBrowserRouter([
  {
    Component: PublicLayout,
    children: [{ index: true, Component: HomePage }],
  },
])
