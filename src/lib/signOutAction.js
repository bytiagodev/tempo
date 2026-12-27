import { replace } from 'react-router'
import { signInPath } from '@/lib/returnAddress'

export const signOutPath = '/gestao/sair'

export function createSignOutAction(signOutThisDevice, forgetWhatWasShown) {
  return async function signOutAction() {
    const outcome = await signOutThisDevice()

    if (outcome !== 'signed_out') return { outcome }

    forgetWhatWasShown()
    return replace(signInPath)
  }
}
