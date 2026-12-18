import { replace } from 'react-router'
import { signInPath } from '@/lib/returnAddress'

export const signOutPath = '/gestao/sair'

export function createSignOutAction(signOutThisDevice) {
  return async function signOutAction() {
    const outcome = await signOutThisDevice()

    return outcome === 'signed_out' ? replace(signInPath) : { outcome }
  }
}
