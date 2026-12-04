export function LabelledState({ label, children }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <span className="text-small text-ink-muted">{label}</span>
      {children}
    </div>
  )
}
