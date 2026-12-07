import { Outlet, ScrollRestoration } from 'react-router'
import { DemoBar } from '@/components/DemoBar'

export function RootLayout() {
  return (
    <>
      <DemoBar />
      <Outlet />
      <ScrollRestoration />
    </>
  )
}
