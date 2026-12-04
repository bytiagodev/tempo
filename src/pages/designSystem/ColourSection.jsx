import { Section } from '@/components/Section'
import { classNames } from '@/lib/classNames'
import { colourTokens } from '@/pages/designSystem/colourTokens'

export function ColourSection() {
  return (
    <Section heading="Cores">
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {colourTokens.map((colour) => (
          <li key={colour.token} className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className={classNames(
                'size-16 shrink-0 rounded-card border border-border-strong',
                colour.swatchClass,
              )}
            />
            <div className="flex flex-col">
              <p className="text-body-ui font-bold">{colour.token}</p>
              <p className="text-small">{colour.hex}</p>
              <p className="text-small text-ink-muted">{colour.measured}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}
