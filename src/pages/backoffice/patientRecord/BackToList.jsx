import { useLocation, useNavigate } from 'react-router'
import { Link } from '@/components/Link'
import { patientListPagePath } from '@/lib/patientList'

function opensElsewhere(event) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0
}

export function BackToList() {
  const { state } = useLocation()
  const navigate = useNavigate()

  function returnToTheListAsItWas(event) {
    if (!state?.openedFromList || opensElsewhere(event)) return

    event.preventDefault()
    navigate(-1)
  }

  return (
    <Link
      to={patientListPagePath}
      onClick={returnToTheListAsItWas}
      className="inline-flex min-h-10 items-center self-start"
    >
      Voltar aos pacientes
    </Link>
  )
}
