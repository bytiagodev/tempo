import { createSignInAction } from '@/lib/signInAction'
import { SignInPage } from '@/pages/backoffice/SignInPage'

export const action = createSignInAction()
export const Component = SignInPage
