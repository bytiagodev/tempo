import { OpeningHoursContent } from '@/components/OpeningHoursContent'
import { formatOpeningPeriods } from '@/lib/openingHours'

export function OpeningHoursList() {
  return (
    <OpeningHoursContent>
      {(groups) => (
        <dl className="flex flex-col gap-2">
          {groups.map(({ days, periods }) => (
            <div key={days}>
              <dt className="font-bold">{days}</dt>
              <dd className="tabular-nums">{formatOpeningPeriods(periods)}</dd>
            </div>
          ))}
        </dl>
      )}
    </OpeningHoursContent>
  )
}
