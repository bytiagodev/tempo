import { PhoneLink } from '@/components/PhoneLink'
import { useOpeningHours } from '@/hooks/useOpeningHours'
import { classNames } from '@/lib/classNames'
import { openingHoursPlaceholder } from '@/lib/openingHours'

const sameCellClasses = 'col-start-1 row-start-1'

export function OpeningHoursContent({ failureClassName, children }) {
  const { status, groups } = useOpeningHours()

  if (status === 'ready') return children(groups)

  return (
    <div className="grid">
      <div
        aria-hidden="true"
        className={classNames('invisible', sameCellClasses)}
      >
        {children(openingHoursPlaceholder)}
      </div>
      {status === 'failed' && (
        <p className={classNames(sameCellClasses, failureClassName)}>
          Não foi possível carregar o horário.{' '}
          <PhoneLink startsSentence className="font-bold" />.
        </p>
      )}
    </div>
  )
}
