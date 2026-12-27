import { useNavigate } from 'react-router'
import { Link } from '@/components/Link'

function opensElsewhere(event) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0
}

export function BackLink({ to, state, cameFromThere, children }) {
  const navigate = useNavigate()

  function returnToThePageAsItWas(event) {
    if (!cameFromThere || opensElsewhere(event)) return

    event.preventDefault()
    navigate(-1)
  }

  return (
    <Link
      to={to}
      state={state}
      onClick={returnToThePageAsItWas}
      className="inline-flex min-h-10 items-center self-start"
    >
      {children}
    </Link>
  )
}
