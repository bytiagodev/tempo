export function SummaryList({ label, children }) {
  return (
    <section
      aria-label={label}
      className="mb-8 rounded-card bg-background-alt px-4 py-2"
    >
      <dl className="divide-y divide-border">{children}</dl>
    </section>
  )
}

export function SummaryRow({ term, value, action }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 py-2">
      <dt className="text-small text-ink-muted">{term}</dt>
      <dd className="col-start-1 font-bold first-letter:uppercase">{value}</dd>
      {action && (
        <dd className="col-start-2 row-span-2 row-start-1">{action}</dd>
      )}
    </div>
  )
}
