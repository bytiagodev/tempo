import { Outlet, useLoaderData } from 'react-router'
import { BackofficeFrame } from '@/pages/backoffice/BackofficeFrame'

export function BackofficeLayout() {
  const { staff } = useLoaderData()

  return (
    <BackofficeFrame staff={staff}>
      <Outlet />
    </BackofficeFrame>
  )
}
