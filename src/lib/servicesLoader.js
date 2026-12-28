export function createServicesLoader(fetchEveryService) {
  return async function loadServices() {
    try {
      return { outcome: 'loaded', services: await fetchEveryService() }
    } catch {
      return { outcome: 'failed' }
    }
  }
}
