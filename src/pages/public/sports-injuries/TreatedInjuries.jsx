import { PhoneLink } from '@/components/PhoneLink'
import { Section } from '@/components/Section'

const suddenInjuries = [
  {
    name: 'Entorse',
    description: 'Um tornozelo ou um joelho torcido, num apoio ou numa queda.',
  },
  {
    name: 'Rotura muscular',
    description: 'Um músculo que cedeu na coxa, no gémeo ou na virilha.',
  },
]

const gradualInjuries = [
  {
    name: 'Joelho que dói a correr',
    description: 'Ao fim de uns quilómetros, a subir ou a descer.',
  },
  {
    name: 'Tendinite',
    description: 'No tendão de Aquiles, no joelho ou no cotovelo.',
  },
  {
    name: 'Dor na canela',
    description: 'Quando volta a correr ou aumenta a distância.',
  },
  {
    name: 'Dor no ombro',
    description: 'A levantar peso, a nadar ou a servir no ténis.',
  },
]

export function TreatedInjuries() {
  return (
    <Section aria-labelledby="lesoes-tratadas">
      <h2
        id="lesoes-tratadas"
        className="mb-10 font-display text-heading-1 md:mb-14"
      >
        Lesões que tratamos
      </h2>
      <div className="grid gap-x-16 gap-y-12 md:grid-cols-[5fr_7fr]">
        <InjuryGroup title="Lesões súbitas" injuries={suddenInjuries} />
        <InjuryGroup
          title="Lesões por esforço repetido"
          injuries={gradualInjuries}
        />
      </div>
      <p className="mt-12">
        Não vê aqui a sua lesão? <PhoneLink startsSentence /> e pergunte.
      </p>
    </Section>
  )
}

function InjuryGroup({ title, injuries }) {
  return (
    <div>
      <h3 className="mb-5 text-lead font-bold text-ink-muted">{title}</h3>
      <ul className="flex flex-col gap-7">
        {injuries.map(({ name, description }) => (
          <li key={name}>
            <h4 className="mb-1 font-display text-heading-2">{name}</h4>
            <p>{description}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
