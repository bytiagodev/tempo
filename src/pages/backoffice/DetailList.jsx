export function DetailList({ children }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 divide-y divide-border border-y border-border">
      {children}
    </dl>
  )
}

export function Detail({ term, children }) {
  return (
    <div className="col-span-full grid min-h-10 grid-cols-subgrid items-center py-1">
      <dt className="text-small text-ink-muted">{term}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  )
}
