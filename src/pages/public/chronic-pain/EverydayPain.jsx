import { PhoneLink } from '@/components/PhoneLink'
import { Section } from '@/components/Section'

const everydayMoments = [
  {
    moment: 'Ao vestir',
    description:
      'Enfiar um casaco ou chegar a uma prateleira alta faz doer o ombro.',
  },
  {
    moment: 'Nas escadas',
    description: 'Subir ou descer passou a custar.',
  },
  {
    moment: 'Nas compras',
    description: 'As idas ficaram mais curtas, e as caminhadas também.',
  },
  {
    moment: 'Na cadeira',
    description: 'Levantar-se, ou sair do carro, demora mais do que antes.',
  },
  {
    moment: 'Há meses',
    description: 'As costas doem, uns dias mais, outros menos.',
  },
]

export function EverydayPain() {
  return (
    <Section aria-labelledby="dor-no-dia-a-dia">
      <h2 id="dor-no-dia-a-dia" className="mb-10 text-heading-3 md:mb-12">
        Quando pode valer a pena vir
      </h2>
      <dl className="flex flex-col gap-7 md:gap-8">
        {everydayMoments.map(({ moment, description }) => (
          <div
            key={moment}
            className="grid items-baseline gap-x-16 gap-y-1 md:grid-cols-[5fr_7fr]"
          >
            <dt className="font-display text-heading-2">{moment}</dt>
            <dd className="text-lead">{description}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-12 text-lead">
        O que se passa é diferente? Ligue para o{' '}
        <PhoneLink className="inline-block py-2.5" /> e pergunte.
      </p>
    </Section>
  )
}
