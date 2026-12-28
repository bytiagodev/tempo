import { fetchAvailability } from '@/lib/availabilityData'
import { resolveFirstVisit } from '@/lib/firstVisit'
import { offersPack } from '@/lib/services'
import { fetchActiveServices, fetchBookableServices } from '@/lib/servicesData'

export async function fetchHomeData(now) {
  const [servicesResult, availabilityResult, activeServicesResult] =
    await Promise.allSettled([
      fetchBookableServices(),
      fetchAvailability(now),
      fetchActiveServices(),
    ])
  const services = servicesResult.value ?? []
  const activeServices = activeServicesResult.value

  return {
    services,
    offersPack: activeServices ? offersPack(activeServices) : true,
    firstVisit: resolveFirstVisit({
      services,
      availability: availabilityResult.value,
      now,
    }),
  }
}
