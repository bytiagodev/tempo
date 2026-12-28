import {
  createOpeningHoursLoader,
  openingHoursPath,
} from '@/lib/openingHoursLoader'
import { NotFoundPage } from '@/pages/public/NotFoundPage'

export function createOpeningHoursDataRoute(fetchRows) {
  return {
    path: openingHoursPath,
    loader: createOpeningHoursLoader(fetchRows),
    shouldRevalidate: () => false,
    Component: NotFoundPage,
    HydrateFallback: NotFoundPage,
  }
}
