import { useState } from 'react'
import { Button } from '@/components/Button'
import { LegMark } from '@/components/LegMark'
import { Logo } from '@/components/Logo'
import { Section } from '@/components/Section'
import { LabelledState } from '@/pages/designSystem/LabelledState'
import { ShowcaseGroup } from '@/pages/designSystem/ShowcaseGroup'

const markSizes = [
  { label: '16 px', className: 'size-4' },
  { label: '32 px', className: 'size-8' },
  { label: '64 px', className: 'size-16' },
]

export function BrandSection() {
  return (
    <Section heading="Marca">
      <div className="flex flex-col gap-10">
        <ShowcaseGroup title="Logótipo">
          <div className="grid sm:grid-cols-3">
            <LogoField className="bg-background-alt" />
            <LogoField className="field-accent" />
            <LogoField className="field-dark text-accent" />
          </div>
        </ShowcaseGroup>
        <ShowcaseGroup title="Símbolo: uma perna a esticar">
          <div className="flex flex-wrap items-end gap-8">
            {markSizes.map((size) => (
              <LabelledState key={size.label} label={size.label}>
                <LegMark className={size.className} />
              </LabelledState>
            ))}
          </div>
        </ShowcaseGroup>
        <ShowcaseGroup title="Abertura, uma vez ao carregar a página">
          <KneeOpening />
        </ShowcaseGroup>
      </div>
    </Section>
  )
}

function LogoField({ className }) {
  return (
    <div className={`flex justify-center px-4 py-12 ${className}`}>
      <Logo className="text-heading-2" />
    </div>
  )
}

function KneeOpening() {
  const [timesOpened, setTimesOpened] = useState(0)

  return (
    <div className="flex flex-col items-start gap-6">
      <LegMark key={timesOpened} opensOnLoad className="size-48" />
      <Button
        variant="secondary"
        onClick={() => setTimesOpened(timesOpened + 1)}
      >
        Repetir a abertura
      </Button>
    </div>
  )
}
