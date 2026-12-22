import { Link } from 'react-router'
import { bookingPath } from '@/lib/bookingSteps'
import { choiceClasses } from '@/lib/choiceClasses'
import { classNames } from '@/lib/classNames'
import {
  listPhysiotherapistChoices,
  noPreference,
} from '@/lib/physiotherapistChoice'

export function PhysiotherapistStep({
  serviceId,
  physiotherapists,
  requestedDay,
  requestedTime,
}) {
  return (
    <ul className="flex flex-col gap-4">
      {listPhysiotherapistChoices(physiotherapists).map(({ id, full_name }) => (
        <li key={id}>
          <Link
            to={bookingPath({
              serviceId,
              physiotherapistId: id,
              lisbonDay: requestedDay,
              time: requestedTime,
            })}
            className={classNames(choiceClasses, 'px-4 py-4')}
          >
            <span className="block font-display text-heading-3">
              {full_name}
            </span>
            {id === noPreference.id && (
              <span className="mt-1 block">
                Mostra as horas livres de todos.
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}
