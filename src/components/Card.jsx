import { classNames } from '@/lib/classNames'
import { panelHeadingClasses } from '@/lib/headingClasses'

export function Card({
  heading,
  headingLevel = 3,
  density = 'public',
  className,
  children,
  ...divProps
}) {
  const Heading = `h${headingLevel}`

  return (
    <div
      className={classNames(
        'rounded-card border border-border bg-surface p-4 sm:p-6',
        className,
      )}
      {...divProps}
    >
      {heading && (
        <Heading className={classNames('mb-3', panelHeadingClasses[density])}>
          {heading}
        </Heading>
      )}
      {children}
    </div>
  )
}
