import { Section } from '@/components/Section'
import { classNames } from '@/lib/classNames'
import { contrastRatio, formatContrast } from '@/lib/contrast'
import { colourPairings, colourTokens } from '@/pages/designSystem/colourTokens'
import { ShowcaseGroup } from '@/pages/designSystem/ShowcaseGroup'

export function ColourSection() {
  return (
    <Section heading="Cores">
      <div className="flex flex-col gap-10">
        <ShowcaseGroup title="Tokens">
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {colourTokens.map((colour) => (
              <li key={colour.token} className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className={classNames(
                    'size-16 shrink-0 border border-border-strong',
                    colour.swatchClass,
                  )}
                />
                <div className="flex flex-col">
                  <p className="text-body-ui font-bold">{colour.token}</p>
                  <p className="text-small">{colour.hex}</p>
                  <p className="text-small text-ink-muted">{colour.use}</p>
                </div>
              </li>
            ))}
          </ul>
        </ShowcaseGroup>
        <ShowcaseGroup title="Contraste dos pares usados">
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
            {colourPairings.map((pairing) => (
              <ColourPairing key={pairing.name} {...pairing} />
            ))}
          </ul>
        </ShowcaseGroup>
      </div>
    </Section>
  )
}

function ColourPairing({ name, foreground, background, minimum }) {
  return (
    <li
      className="flex flex-col justify-between gap-4 p-4"
      style={{ color: foreground, backgroundColor: background }}
    >
      <span className="text-body-ui font-medium">{name}</span>
      <span className="text-lead font-bold tabular-nums">
        {formatContrast(contrastRatio(foreground, background))}
        <span className="block text-small font-medium">
          mínimo {formatContrast(minimum)}
        </span>
      </span>
    </li>
  )
}
