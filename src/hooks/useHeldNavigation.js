import { useBlocker } from 'react-router'
import { signInPath } from '@/lib/returnAddress'
import { signOutPath } from '@/lib/signOutAction'

const pathsNeverHeldBack = [signInPath, signOutPath]

export function useHeldNavigation(isHeld) {
  useBlocker(
    ({ currentLocation, nextLocation }) =>
      isHeld &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search) &&
      !pathsNeverHeldBack.includes(nextLocation.pathname),
  )
}
