import { classNames } from '@/lib/classNames'

export function SummaryList({ label, className, children }) {
  return (
    <section aria-label={label} className={className}>
      <dl className="divide-y divide-border border-y border-border">
        {children}
      </dl>
    </section>
  )
}

export function SummaryRow({ term, value, action, large = false }) {
  return (
    <div
      className={classNames(
        'grid grid-cols-[4.5rem_1fr_auto] items-center gap-x-3',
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
