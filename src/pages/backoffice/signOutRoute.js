import { redirect } from 'react-router'
import { signInPath } from '@/lib/returnAddress'
import { createSignOutAction } from '@/lib/signOutAction'
import { signOutThisDevice } from '@/lib/signOutRequest'

export const loader = () => redirect(signInPath)
export const action = createSignOutAction(signOutThisDevice)
