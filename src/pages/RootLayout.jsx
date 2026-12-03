import { Outlet } from 'react-router'
import { DemoBar } from '@/components/DemoBar'

export function RootLayout() {
  return (
    <>
      <DemoBar />
      <Outlet />
    </>
  )
}
