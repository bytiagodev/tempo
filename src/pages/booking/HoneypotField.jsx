export function HoneypotField(inputProps) {
  return (
    <div inert aria-hidden="true" className="absolute -left-[999rem]">
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        data-1p-ignore
        data-bwignore
        data-lpignore="true"
        data-form-type="other"
        {...inputProps}
      />
    </div>
  )
}
