import { replace } from 'react-router'
import {
  backofficePath,
  readReturnAddress,
  returnQueryName,
} from '@/lib/returnAddress'
import { signInWithPassword } from '@/lib/signInRequest'

function readCredentials(formData, profiles) {
  const profile = formData.get('profile')

  if (profile !== null && Object.hasOwn(profiles, profile)) {
    return { credentials: profiles[profile], destination: backofficePath }
  }

  return {
    credentials: {
      email: String(formData.get('email') ?? '').trim(),
      password: String(formData.get('password') ?? ''),
    },
    destination: readReturnAddress(formData.get(returnQueryName)),
  }
}

export function createSignInAction(profiles = {}) {
  return async function signInAction({ request }) {
    const { credentials, destination } = readCredentials(
      await request.formData(),
      profiles,
    )
    const outcome = await signInWithPassword(credentials)

    return outcome === 'signed_in' ? replace(destination) : { outcome }
  }
}
