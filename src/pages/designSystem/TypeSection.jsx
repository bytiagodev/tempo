import { Section } from '@/components/Section'

const typeSteps = [
  {
    name: 'text-display',
    detail: 'Larga 800, 36 a 104 px conforme a largura do ecrã',
    className: 'font-display text-display',
    sample: 'Onde dói?',
  },
  {
    name: 'text-heading-1',
    detail: 'Larga 800, 32 a 64 px conforme a largura do ecrã',
    className: 'font-display text-heading-1',
    sample: 'Lesões desportivas e dor crónica',
  },
  {
    name: 'text-heading-2',
    detail: 'Larga 750, 28 a 44 px conforme a largura do ecrã',
    className: 'font-display text-heading-2',
    sample: 'Ação e acompanhamento',
  },
  {
    name: 'text-heading-3',
    detail: 'Larga 700, 24 px (público)',
    className: 'font-display text-heading-3',
    sample: 'Atendimento em Carvalhos, Pedroso',
  },
  {
    name: 'text-heading-3',
    detail: 'Normal 700, 24 px (backoffice)',
    className: 'text-heading-3 font-bold',
    sample: 'Painel de hoje',
  },
  {
    name: 'tabular-nums',
    detail: 'Normal 700, horas, preços e telefone',
    className: 'text-heading-3 font-bold tabular-nums',
    sample: '000 000 000, 45 €, 09:00–13:00 e 14:30–19:30',
  },
  {
    name: 'text-lead',
    detail: 'Normal 400, 20 px',
    className: 'text-lead',
    sample: 'Marcações e perguntas, por telefone ou aqui no site.',
  },
  {
    name: 'text-body',
    detail: 'Normal 400, 18 px (público)',
    className: 'text-body',
    sample: 'Atenção às pessoas: ação, põe, pés, ã, õ, ç, é e ê.',
  },
  {
    name: 'text-body-ui',
    detail: 'Normal 400, 16 px (backoffice)',
    className: 'text-body-ui',
    sample: 'Nome completo, telefone e data de nascimento.',
  },
  {
    name: 'text-small',
    detail: 'Normal 400, 14 px, o mínimo',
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
