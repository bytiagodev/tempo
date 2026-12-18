import { redirect } from 'react-router'
import { signInWithPassword } from '@/lib/signInRequest'

export const afterSignInPath = '/gestao'

function readCredentials(formData, profiles) {
  const profile = formData.get('profile')

  if (profile !== null && Object.hasOwn(profiles, profile)) {
    return profiles[profile]
  }

  return {
    email: String(formData.get('email') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
  }
}

export function createSignInAction(profiles = {}) {
  return async function signInAction({ request }) {
    const credentials = readCredentials(await request.formData(), profiles)
    const outcome = await signInWithPassword(credentials)

    return outcome === 'signed_in' ? redirect(afterSignInPath) : { outcome }
  }
}
