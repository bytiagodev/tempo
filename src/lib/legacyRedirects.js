import { redirect } from 'react-router'
import { clinicPage } from '@/lib/publicPages'

export function redirectToClinicPage() {
  return redirect(clinicPage.path)
}
