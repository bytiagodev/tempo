import { useId } from 'react'
import { Container } from '@/components/Container'
import { classNames } from '@/lib/classNames'
import { sectionHeadingClasses } from '@/lib/headingClasses'

const densityClasses = {
  public: 'py-16 md:py-24',
  backoffice: 'py-3',
}

const backgroundClasses = {
  alt: 'bg-background-alt',
  accent: 'field-accent',
}

const headingSpacingClasses = {
  public: 'mb-6',
  backoffice: 'mb-3',
}

export function Section({
  heading,
  density = 'public',
  background,
  width,
  className,
  children,
  ...sectionProps
}) {
  const headingId = useId()

  return (
    <section
      aria-labelledby={heading ? headingId : undefined}
      className={classNames(
        densityClasses[density],
        backgroundClasses[background],
        className,
      )}
      {...sectionProps}
    >
      <Container width={width}>
        {heading && (
          <h2
            id={headingId}
            className={classNames(
              sectionHeadingClasses[density],
              headingSpacingClasses[density],
            )}
          >
            {heading}
          </h2>
        )}
        {children}
      </Container>
    </section>
  )
}
