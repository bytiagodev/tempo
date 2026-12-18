import { createSignedInRedirect } from '@/lib/backofficeGuard'
import { createSignInAction } from '@/lib/signInAction'
import { readStaffSession } from '@/lib/staffSession'
import { SignInPage } from '@/pages/backoffice/SignInPage'

export const loader = createSignedInRedirect(readStaffSession)
export const action = createSignInAction()
export const Component = SignInPage
