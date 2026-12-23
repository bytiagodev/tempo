import { useEffect, useRef } from 'react'
import { useLocation, useNavigate, useNavigation } from 'react-router'
import { appointmentLinkId } from '@/hooks/useAppointmentLink'
import { findAppointment } from '@/lib/agenda'
import {
  agendaPath,
  appointmentParameter,
  physiotherapistParameter,
} from '@/lib/agendaAddress'

function useLatestAgendaLocation() {
  const location = useLocation()
  const { location: nextLocation } = useNavigation()

  return nextLocation?.pathname === location.pathname ? nextLocation : location
}

function useFocusOnAppointmentAfterClosing(openId) {
  const lastOpenIdRef = useRef(null)

  useEffect(() => {
    if (openId === null && lastOpenIdRef.current !== null) {
      document.getElementById(appointmentLinkId(lastOpenIdRef.current))?.focus()
    }
    lastOpenIdRef.current = openId
  }, [openId])
}

export function useAppointmentPanel(agendaData) {
  const navigate = useNavigate()
  const { search, state } = useLatestAgendaLocation()
  const searchParams = new URLSearchParams(search)
  const requestedId = searchParams.get(appointmentParameter)
  const isLoaded = agendaData.agenda !== null
  const appointment =
    isLoaded && requestedId ? findAppointment(agendaData, requestedId) : null
  useFocusOnAppointmentAfterClosing(appointment?.id ?? null)

  function closePanel() {
    if (state?.openedFromAgenda) {
      navigate(-1)
      return
    }

    const { lisbonDay, view } = agendaData
    const physiotherapistId = searchParams.get(physiotherapistParameter)
    navigate(agendaPath({ lisbonDay, physiotherapistId, view }), {
      replace: true,
      preventScrollReset: true,
    })
  }

  return {
    appointment,
    isMissing: Boolean(isLoaded && requestedId && !appointment),
    closePanel,
  }
}
