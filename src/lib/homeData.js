import { fetchAvailability } from '@/lib/availabilityData'
import { resolveFirstVisit } from '@/lib/firstVisit'
import { fetchBookableServices } from '@/lib/servicesData'

export async function fetchHomeData(now) {
  const [servicesResult, availabilityResult] = await Promise.allSettled([
    fetchBookableServices(),
    fetchAvailability(now),
  ])
  const services = servicesResult.value ?? []

  return {
    services,
    firstVisit: resolveFirstVisit({
      services,
      availability: availabilityResult.value,
      now,
    }),
  }
}
