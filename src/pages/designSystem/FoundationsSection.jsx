import { Section } from '@/components/Section'
import { classNames } from '@/lib/classNames'
import { ShowcaseGroup } from '@/pages/designSystem/ShowcaseGroup'

const spacingSteps = [
  { pixels: 4, widthClass: 'w-1' },
  { pixels: 8, widthClass: 'w-2' },
  { pixels: 12, widthClass: 'w-3' },
  { pixels: 16, widthClass: 'w-4' },
  { pixels: 24, widthClass: 'w-6' },
  { pixels: 32, widthClass: 'w-8' },
  { pixels: 48, widthClass: 'w-12' },
  { pixels: 64, widthClass: 'w-16' },
  { pixels: 96, widthClass: 'w-24' },
]

const radiusSteps = [
  {
    name: 'rounded-control',
    detail: '6 px, botões e campos',
    className: 'rounded-control',
  },
  {
    name: 'rounded-card',
    detail: '12 px, cartões, painéis e janelas',
    className: 'rounded-card',
  },
  {
    name: 'rounded-pill',
    detail: '999 px, etiquetas',
    className: 'rounded-pill',
  },
]

export function FoundationsSection() {
  return (
    <Section heading="Espaçamento, raios e sombra">
      <div className="flex flex-col gap-10">
        <ShowcaseGroup title="Espaçamento, base de 4 px">
          <ul className="flex flex-col gap-2">
            {spacingSteps.map((step) => (
              <li
                key={step.pixels}
                className="flex items-center gap-4 text-small"
              >
                <span className="w-16 shrink-0 text-ink-muted">
                  {step.pixels} px
                </span>
                <span
                  aria-hidden="true"
                  className={classNames(
                    'block h-4 bg-primary',
                    step.widthClass,
                  )}
                />
              </li>
            ))}
          </ul>
        </ShowcaseGroup>
        <ShowcaseGroup title="Raios">
          <ul className="flex flex-wrap gap-6">
            {radiusSteps.map((radius) => (
              <li key={radius.name} className="flex flex-col items-start gap-2">
                <span
                  aria-hidden="true"
                  className={classNames(
                    'size-20 border-2 border-primary bg-primary-tint',
                    radius.className,
                  )}
                />
                <p className="text-small">{radius.name}</p>
                <p className="text-small text-ink-muted">{radius.detail}</p>
              </li>
            ))}
          </ul>
        </ShowcaseGroup>
        <ShowcaseGroup title="Sombra">
          <div className="flex flex-col items-start gap-2">
            <div
              aria-hidden="true"
              className="h-20 w-64 rounded-card bg-surface shadow-overlay"
            />
            <p className="text-small">
              shadow-overlay: janelas, menus e avisos
            </p>
          </div>
        </ShowcaseGroup>
      </div>
    </Section>
  )
}
