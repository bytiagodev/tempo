import { useRevalidator } from 'react-router'
import { Button } from '@/components/Button'
import { PhoneLink } from '@/components/PhoneLink'

function focusAtTop(element) {
  element?.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

export function BookingUnavailable({ takesFocus }) {
  const revalidator = useRevalidator()

  return (
    <>
      <p
        ref={takesFocus ? focusAtTop : undefined}
        tabIndex={-1}
        className="mb-6 text-lead"
      >
        Não foi possível carregar a marcação agora. Para marcar, ligue para o{' '}
        <PhoneLink className="inline-block py-2 font-bold" />.
      </p>
      <Button
        variant="secondary"
        loading={revalidator.state === 'loading'}
        loadingLabel="A carregar"
        onClick={() => revalidator.revalidate()}
        className="w-full sm:w-auto"
      >
        Tentar de novo
      </Button>
    </>
  )
}
