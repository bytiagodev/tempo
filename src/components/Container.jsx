import { classNames } from '@/lib/classNames'

const widthClasses = {
  content: 'max-w-content',
  reading: 'max-w-reading',
}

export function Container({
  width = 'content',
  className,
  children,
  ...divProps
}) {
  return (
    <div
      className={classNames(
        'mx-auto w-full px-gutter',
        widthClasses[width],
        className,
      )}
      {...divProps}
    >
      {children}
    </div>
  )
}
