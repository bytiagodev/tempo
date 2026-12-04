export function FieldError({ id, children }) {
  if (!children) return null

  return (
    <p id={id} className="text-small font-bold text-danger">
      {children}
    </p>
  )
}
