import { formatOpeningPeriods, practice } from '@/lib/practice'

export function OpeningHoursList() {
  return (
    <dl className="flex flex-col gap-2">
      {practice.openingHours.map(({ days, periods }) => (
        <div key={days}>
          <dt className="font-bold">{days}</dt>
          <dd className="tabular-nums">{formatOpeningPeriods(periods)}</dd>
        </div>
      ))}
    </dl>
  )
}
