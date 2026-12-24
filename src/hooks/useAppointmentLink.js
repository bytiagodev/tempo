import { useLoaderData, useSearchParams } from 'react-router'
import {
  agendaPath,
  appointmentParameter,
  physiotherapistParameter,
} from '@/lib/agendaAddress'

export function appointmentLinkId(appointmentId) {
  return `consulta-${appointmentId}`
}

export function useAppointmentLink(appointmentId) {
  const { lisbonDay, view } = useLoaderData()
  const [searchParams] = useSearchParams()

  return {
    id: appointmentLinkId(appointmentId),
    to: agendaPath({
      lisbonDay,
      physiotherapistId: searchParams.get(physiotherapistParameter),
      view,
      appointmentId,
    }),
    state: { openedFromAgenda: !searchParams.has(appointmentParameter) },
    preventScrollReset: true,
  }
}
