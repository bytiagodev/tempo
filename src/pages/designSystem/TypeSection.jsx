import { Section } from '@/components/Section'

const typeSteps = [
  {
    name: 'text-display',
    detail: 'Serif 600, 36 px no telemóvel, 48 px a partir de 640 px',
    className: 'font-serif font-semibold text-display',
    sample: 'Cuidar do movimento',
  },
  {
    name: 'text-heading-1',
    detail: 'Serif 600, 32 px no telemóvel, 38 px a partir de 640 px',
    className: 'font-serif font-semibold text-heading-1',
    sample: 'Lesões desportivas e dor crónica',
  },
  {
    name: 'text-heading-2',
    detail: 'Serif 600, 30 px',
    className: 'font-serif font-semibold text-heading-2',
    sample: 'Ação e acompanhamento',
  },
  {
    name: 'text-heading-3',
    detail: 'Serif 600, 24 px (público)',
    className: 'font-serif font-semibold text-heading-3',
    sample: 'Atendimento em Carvalhos, Pedroso',
  },
  {
    name: 'text-heading-3',
    detail: 'Sans 700, 24 px (backoffice)',
    className: 'text-heading-3 font-bold',
    sample: 'Painel de hoje',
  },
  {
    name: 'text-lead',
    detail: 'Sans 400, 20 px',
    className: 'text-lead',
    sample: 'Marcações e perguntas, por telefone ou aqui no site.',
  },
  {
    name: 'text-body',
    detail: 'Sans 400, 18 px (público)',
    className: 'text-body',
    sample: 'Atenção às pessoas: ação, põe, pés, ã, õ, ç, é e ê.',
  },
  {
    name: 'text-body-ui',
    detail: 'Sans 400, 16 px (backoffice)',
    className: 'text-body-ui',
    sample: 'Nome completo, telefone e data de nascimento.',
  },
  {
    name: 'text-small',
    detail: 'Sans 400, 14 px, o mínimo',
    className: 'text-small',
    sample: 'Dica: escreva o telefone sem espaços.',
  },
]

export function TypeSection() {
  return (
    <Section heading="Tipografia">
      <ul className="flex flex-col gap-6">
        {typeSteps.map((step) => (
          <li
            key={`${step.name}-${step.detail}`}
            className="flex flex-col gap-2 border-t border-border pt-4"
          >
            <p className="text-small text-ink-muted">
              {step.name}: {step.detail}
            </p>
            <p className={step.className}>{step.sample}</p>
          </li>
        ))}
      </ul>
    </Section>
  )
}
