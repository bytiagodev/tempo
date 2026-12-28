import { createContext, useContext } from 'react'
import { openingHoursLoading } from '@/lib/openingHours'

export const OpeningHoursContext = createContext(openingHoursLoading)

export function useOpeningHours() {
  return useContext(OpeningHoursContext)
}
