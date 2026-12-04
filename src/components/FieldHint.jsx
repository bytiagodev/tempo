export function FieldHint({ id, children }) {
  if (!children) return null

  return (
    <p id={id} className="text-small text-ink-muted">
      {children}
    </p>
  )
}
