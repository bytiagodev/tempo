import { useLocation } from 'react-router'
import { patientListPagePath } from '@/lib/patientList'
import { BackLink } from '@/pages/backoffice/BackLink'

export function BackToList() {
  const { state } = useLocation()

  return (
    <BackLink to={patientListPagePath} cameFromThere={state?.openedFromList}>
      Voltar aos pacientes
    </BackLink>
  )
}
