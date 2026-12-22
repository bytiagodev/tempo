import { classNames } from '@/lib/classNames'

export function SummaryList({ label, className, children }) {
  return (
    <section aria-label={label} className={className}>
      <dl className="grid grid-cols-[minmax(4.5rem,auto)_1fr_auto] gap-x-3 divide-y divide-border border-y border-border">
        {children}
      </dl>
    </section>
  )
}

export function SummaryRow({ term, value, action, large = false }) {
  return (
    <div
      className={classNames(
        'col-span-full grid grid-cols-subgrid items-center',
        large ? 'py-4' : 'min-h-12',
      )}
    >
      <dt className="text-small text-ink-muted">{term}</dt>
      <dd
        className={classNames(
          'font-bold first-letter:uppercase',
          large && 'text-lead',
        )}
      >
        {value}
      </dd>
      {action && <dd>{action}</dd>}
    </div>
  )
}
