import { Section } from '@/components/Section'

const workingPrinciples = [
  {
    title: 'Primeiro, avaliar',
    description:
      'Antes de decidir o que fazer, ouvimos o que se passa e vemos como a pessoa se mexe.',
  },
  {
    title: 'Um plano que se percebe',
    description:
      'Dizemos o que encontrámos e o que propomos, em palavras do dia a dia. Os passos seguintes decidem-se em conjunto.',
  },
  {
    title: 'A mesma pessoa do início ao fim',
    description:
      'Ao marcar, pode escolher quem fez a avaliação. As dúvidas que surgem pelo caminho vão para quem já conhece o caso.',
  },
  {
    title: 'Quando é caso para um médico',
    description:
      'A fisioterapia não serve para tudo. Se o assunto for para um médico, dizemos isso com clareza.',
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
