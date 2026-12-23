import { classNames } from '@/lib/classNames'

export function PageHeading({ children, className = 'mb-4' }) {
  return (
    <h1 className={classNames('font-display text-heading-3', className)}>
      {children}
    </h1>
  )
}
