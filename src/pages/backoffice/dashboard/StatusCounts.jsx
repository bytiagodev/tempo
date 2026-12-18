import { statusCountLabels } from '@/lib/appointmentStatusLabels'
import { appointmentStatuses } from '@/lib/dashboard'

export function StatusCounts({ counts }) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-small">
      {appointmentStatuses.map((status) => (
        <div key={status} className="flex gap-1.5">
          <dt>{statusCountLabels[status]}</dt>
          <dd className="font-bold tabular-nums">{counts[status]}</dd>
        </div>
      ))}
    </dl>
  )
}
