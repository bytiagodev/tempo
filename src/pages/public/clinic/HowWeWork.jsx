import { Section } from '@/components/Section'

const workingPrinciples = [
  {
    title: 'Primeiro, avaliar',
    description: 'Perguntamos o que dói e vemos como se mexe.',
  },
  {
    title: 'Um plano que se percebe',
    description:
      'Explicamos o que encontrámos e decidimos consigo o que fazer a seguir.',
  },
  {
    title: 'A mesma pessoa do início ao fim',
    description: 'Ao marcar, pode escolher quem fez a avaliação.',
  },
  {
    title: 'Quando é caso para um médico',
    description:
      'Se precisar de consultar um médico, dizemos-lhe na avaliação.',
  },
]

export function HowWeWork() {
  return (
    <Section aria-labelledby="como-trabalhamos">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[5fr_7fr]">
        <h2 id="como-trabalhamos" className="font-display text-heading-1">
          Como trabalhamos
        </h2>
        <div className="flex flex-col gap-10">
          {workingPrinciples.map(({ title, description }) => (
            <div key={title}>
              <h3 className="mb-2 font-display text-heading-3">{title}</h3>
              <p className="max-w-reading text-lead">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </Section>
  )
}
