export function FieldError({ id, children }) {
  if (!children) return null

  return (
    <p id={id} className="flex gap-2 text-small font-bold text-danger">
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="mt-0.5 size-4 shrink-0"
      >
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0ZM7 3.5h2V9H7ZM7 10.5h2v2H7Z"
        />
      </svg>
      {children}
    </p>
  )
}
