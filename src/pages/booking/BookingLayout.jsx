import { Container } from '@/components/Container'
import { classNames } from '@/lib/classNames'

export const pageName = 'Marcar consulta'
export const splitClasses = 'grid gap-x-16 lg:grid-cols-[5fr_7fr]'

export function BookingLayout({ tracker, children }) {
  return (
    <>
      <section className="field-accent">
        <Container
          className={classNames(
            splitClasses,
            'gap-y-4 pt-6 pb-4 lg:pt-12 lg:pb-8',
          )}
        >
          <h1 className="font-display text-heading-1 lg:self-end">
            {pageName}
          </h1>
          <div className="lg:self-end">{tracker}</div>
        </Container>
      </section>
      <Container className="pt-8 pb-16 lg:pt-12 lg:pb-24">{children}</Container>
    </>
  )
}
