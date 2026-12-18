import { useFetcher } from 'react-router'
import { signOutPath } from '@/lib/signOutAction'

export function useSignOut() {
  const fetcher = useFetcher()
  const isSigningOut = fetcher.state !== 'idle'

  function signOut() {
    if (isSigningOut) return

    fetcher.submit(null, { method: 'post', action: signOutPath })
  }

  return {
    signOut,
    isSigningOut,
    hasFailed: !isSigningOut && fetcher.data?.outcome === 'failed',
  }
}
