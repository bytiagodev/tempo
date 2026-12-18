import { demoAccounts } from '@/lib/demoAccounts'
import { createSignInAction } from '@/lib/signInAction'
import { DemoSignInPage } from '@/pages/backoffice/DemoSignInPage'

export const action = createSignInAction(demoAccounts)
export const Component = DemoSignInPage
