import { Button } from '@/components/Button'
import { Link } from '@/components/Link'
import { Section } from '@/components/Section'
import { LabelledState } from '@/pages/designSystem/LabelledState'
import { ShowcaseGroup } from '@/pages/designSystem/ShowcaseGroup'

const buttonGroups = [
  { variant: 'primary', title: 'Primário', label: 'Marcar consulta' },
  { variant: 'secondary', title: 'Secundário', label: 'Ver detalhes' },
  { variant: 'danger', title: 'Destrutivo', label: 'Cancelar consulta' },
]

const densities = [
  { density: 'public', detail: 'Público, 48 px' },
  { density: 'backoffice', detail: 'Backoffice, 40 px' },
]

function ButtonStates({ variant, density, label }) {
  return (
    <div className="flex flex-wrap items-start gap-6">
      <LabelledState label="Normal">
        <Button variant={variant} density={density}>
          {label}
        </Button>
      </LabelledState>
      <LabelledState label="Desativado">
        <Button variant={variant} density={density} disabled>
          {label}
        </Button>
      </LabelledState>
      <LabelledState label="Em envio">
        <Button variant={variant} density={density} loading>
          {label}
        </Button>
      </LabelledState>
    </div>
  )
}

export function ActionsSection() {
  return (
    <Section heading="Botões e ligações">
      <div className="flex flex-col gap-10">
        {buttonGroups.map((group) => (
          <ShowcaseGroup key={group.variant} title={group.title}>
            {densities.map((densityGroup) => (
              <div key={densityGroup.density} className="flex flex-col gap-3">
                <p className="text-small text-ink-muted">
                  {densityGroup.detail}
                </p>
                <ButtonStates
                  variant={group.variant}
                  density={densityGroup.density}
                  label={group.label}
                />
              </div>
            ))}
          </ShowcaseGroup>
        ))}
        <ShowcaseGroup title="Ligações">
          <div className="flex flex-wrap gap-6">
            <LabelledState label="Rota interna">
              <Link to="/marcar">Marcar consulta</Link>
            </LabelledState>
            <LabelledState label="Ligação externa">
              <Link href="https://www.w3.org/WAI/WCAG22/quickref/">
                Critérios WCAG 2.2
              </Link>
            </LabelledState>
          </div>
        </ShowcaseGroup>
      </div>
    </Section>
  )
}
