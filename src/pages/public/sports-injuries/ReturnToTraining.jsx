import { Photo } from '@/components/Photo'
import { sportsInjuriesPhotos } from '@/lib/sportsInjuriesPhotos'

const stages = [
  {
    title: 'Avaliação',
    description:
      'Falamos da lesão e do seu desporto, e vemos como a zona se mexe.',
  },
  {
    title: 'Plano',
    description:
      'Explicamos o que encontrámos e o que pode continuar a treinar.',
  },
  {
    title: 'Sessões',
    description:
      'Movimento e força, com exercícios mais exigentes à medida que o corpo responde.',
  },
  {
    title: 'Regresso',
    description:
      'Antes de voltar por inteiro, é altura de experimentar correr, saltar ou mudar de direção.',
  },
]

export function ReturnToTraining() {
  return (
    <section
      aria-labelledby="regresso-ao-treino"
      className="descent field-dark"
    >
      <div className="angle-frame descent-photo">
        <Photo
          photo={sportsInjuriesPhotos.shoulderMobility}
          sizes="(min-width: 80rem) 64vw, 100vw"
          className="size-full object-cover object-[30%_30%] angle-cut-right min-[100rem]:object-[30%_22%]"
        />
      </div>
      <div className="px-gutter py-12 xl:relative xl:px-0 xl:pt-20 xl:pb-0">
        <h2
          id="regresso-ao-treino"
          className="descent-heading font-display text-heading-2"
        >
          Da lesão ao treino
        </h2>
        <ol className="mt-10 flex flex-col gap-8 xl:mt-0 xl:gap-0">
          {stages.map(({ title, description }, index) => (
            <li
              key={title}
              className="descent-step"
              style={{ '--step': index + 1 }}
            >
              <h3 className="mb-1 text-heading-3 text-accent">{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
