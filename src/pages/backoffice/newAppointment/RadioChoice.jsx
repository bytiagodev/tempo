import { classNames } from '@/lib/classNames'

const choiceClasses =
  'relative flex min-h-10 cursor-pointer items-center rounded-control border border-border-strong bg-surface text-body-ui hover:border-ink has-checked:field-accent has-checked:border-ink has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus'

export function RadioChoice({ className, style, children, ...inputProps }) {
  return (
    <label className={classNames(choiceClasses, className)} style={style}>
      <input type="radio" className="sr-only" {...inputProps} />
      {children}
    </label>
  )
}
