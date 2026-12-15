import { Section } from '@/components/Section'

export function RecoveryTime() {
  return (
    <Section aria-labelledby="tempo-de-regresso">
      <div className="grid gap-x-16 gap-y-12 md:grid-cols-[7fr_5fr]">
        <div>
          <h2
            id="tempo-de-regresso"
            className="mb-6 font-display text-heading-1"
          >
            Quanto tempo até voltar?
          </h2>
          <p className="max-w-reading text-lead">
            Depende da lesão e do desporto que faz, e sem avaliar qualquer
            número seria um palpite. Com a avaliação feita, fica a saber o que
            precisa de conseguir fazer antes de voltar.
          </p>
        </div>
        <div className="flex flex-col gap-8 md:pt-2">
          <div>
            <h3 className="mb-1 text-heading-3">O que trazer</h3>
            <p>
              Calções, ou outra roupa que destape a zona lesionada. Se corre, os
              ténis com que treina. Se tiver exames ou relatórios, também.
            </p>
          </div>
          <div>
            <h3 className="mb-1 text-heading-3">Receita médica</h3>
            <p>
              Não precisa. Se na avaliação virmos que é caso para um médico,
              dizemos-lhe.
            </p>
          </div>
        </div>
      </div>
    </Section>
  )
}
