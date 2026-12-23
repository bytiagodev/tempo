export function ClosedNotice({ message, reasons }) {
  return (
    <div className="max-w-reading bg-background-alt p-4">
      <p className="font-bold">{message}</p>
      {reasons.map((reason) => (
        <p key={reason} className="text-small">
          {reason}
        </p>
      ))}
    </div>
  )
}
