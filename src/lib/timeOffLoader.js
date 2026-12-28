export function createTimeOffLoader(fetchPhysiotherapists, fetchTimeOff) {
  return async function loadTimeOff() {
    try {
      const [physiotherapists, timeOff] = await Promise.all([
        fetchPhysiotherapists(),
        fetchTimeOff(new Date()),
      ])

      return { outcome: 'loaded', physiotherapists, timeOff }
    } catch {
      return { outcome: 'failed' }
    }
  }
}
