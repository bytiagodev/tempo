import { Link } from 'react-router'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { classNames } from '@/lib/classNames'
import { formatMobilePhone } from '@/lib/contactLinks'
import { nextAppointmentText, patientRecordPath } from '@/lib/patientList'
import { openedFromListState } from '@/lib/patientRecord'

const columnClasses =
  'md:grid-cols-[minmax(0,1fr)_8rem_13rem] md:items-center md:gap-x-4'

function PatientRow({ patient, now }) {
  const nextStart = patient.next_appointment_start

  return (
    <li>
      <Link
        to={patientRecordPath(patient.id)}
        state={openedFromListState}
        className={classNames(
          'grid min-h-11 px-3 py-2 text-body-ui hover:field-accent focus-visible:-outline-offset-3',
          columnClasses,
        )}
      >
        <span className="font-bold wrap-anywhere underline underline-offset-4">
          {patient.full_name}
        </span>
        <span className="tabular-nums">
          <span className="sr-only">Telemóvel </span>
          {formatMobilePhone(patient.phone)}
        </span>
        <span
          className={classNames('tabular-nums', !nextStart && 'text-ink-muted')}
        >
          {nextStart && <span className="md:sr-only">Próxima consulta: </span>}
          {nextAppointmentText(nextStart, now)}
        </span>
      </Link>
    </li>
  )
}

export function PatientRows({ patients }) {
  const now = useCurrentTime()

  return (
    <div>
      <div
        aria-hidden="true"
        className={classNames(
          'hidden border-b border-border-strong px-3 pb-1 text-small font-bold md:grid',
          columnClasses,
        )}
      >
        <span>Nome</span>
        <span>Telemóvel</span>
        <span>Próxima consulta</span>
      </div>
      <ul
        aria-label="Lista de pacientes"
        className="divide-y divide-border border-y border-border md:border-t-0"
      >
        {patients.map((patient) => (
          <PatientRow key={patient.id} patient={patient} now={now} />
        ))}
      </ul>
    </div>
  )
}
