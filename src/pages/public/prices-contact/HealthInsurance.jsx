import { Section } from '@/components/Section'

export function HealthInsurance() {
  return (
    <Section aria-labelledby="seguro-de-saude">
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[5fr_7fr]">
        <h2 id="seguro-de-saude" className="font-display text-heading-1">
          Seguro de saúde
        </h2>
        <div className="flex max-w-reading flex-col gap-4 text-lead">
          <p className="font-display text-heading-3">
            A Tempo não tem acordos com seguradoras. Paga-se a consulta e
            recebe-se uma{' '}
            <span className="whitespace-nowrap">fatura-recibo</span>.
          </p>
          <p>
            Para saber se há reembolso, pergunte à seguradora, de preferência
            antes da primeira consulta.
          </p>
          <p>
            Para marcar não precisa de receita médica, mas a seguradora pode
            pedir uma para reembolsar.
          </p>
        </div>
      </div>
    </Section>
  )
}
