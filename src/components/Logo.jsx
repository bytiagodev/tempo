import { LegMark } from '@/components/LegMark'
import { classNames } from '@/lib/classNames'
import { practice } from '@/lib/practice'

export function Logo({ opensOnLoad, className }) {
  const { brandName, activity } = practice.wordmark

  return (
    <span
      className={classNames(
        'inline-flex items-center gap-[0.4em] text-heading-3 leading-none',
        className,
      )}
    >
      <LegMark opensOnLoad={opensOnLoad} className="size-[1.75em] shrink-0" />
      <span className="flex flex-col gap-[0.1em]">
        <span className="font-display font-extrabold">{brandName}</span>{' '}
        <span className="text-[0.6em] font-medium tracking-normal">
          {activity}
        </span>
      </span>
    </span>
  )
}
