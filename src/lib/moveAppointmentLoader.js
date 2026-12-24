import { appointmentParameter } from '@/lib/agendaAddress'
import { createDeskBookingLoader } from '@/lib/deskBookingLoader'

export function createMoveAppointmentLoader(fetchAppointment, fetchRows) {
  const loadTimes = createDeskBookingLoader(fetchRows)

  return async function loadMoveAppointment({ request }) {
    const { searchParams } = new URL(request.url)
    const appointmentId = searchParams.get(appointmentParameter)

    const [times, found] = await Promise.all([
      loadTimes({ request }),
      fetchAppointment(appointmentId).then(
        (appointment) => ({ appointment, failed: false }),
        () => ({ appointment: null, failed: true }),
      ),
    ])

    return { ...times, ...found }
  }
}
