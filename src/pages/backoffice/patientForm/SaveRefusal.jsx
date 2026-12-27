import { Link } from '@/components/Link'
import { patientListPagePath, patientRecordPath } from '@/lib/patientList'
import { patientSaveRefusalText } from '@/lib/patientSaveOutcome'
import { dangerNoticeClasses } from '@/lib/noticeClasses'

const linkClasses = 'inline-flex min-h-10 items-center'

export function SaveRefusal({ refusal, noticeRef }) {
  return (
    <div role="alert" className="empty:hidden">
      {refusal && (
        <div ref={noticeRef} tabIndex={-1} className={dangerNoticeClasses}>
          <p>{patientSaveRefusalText(refusal.outcome)}</p>
          {refusal.outcome === 'patient_exists' && (
            <Link
              to={patientRecordPath(refusal.otherPatientId)}
              className={linkClasses}
            >
              Abrir a ficha desse paciente
            </Link>
          )}
          {refusal.outcome === 'patient_not_found' && (
            <Link to={patientListPagePath} className={linkClasses}>
              Ver a lista de pacientes
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
