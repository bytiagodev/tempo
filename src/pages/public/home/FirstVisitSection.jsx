import { Container } from '@/components/Container'
import { Photo } from '@/components/Photo'
import { homePhotos } from '@/lib/homePhotos'

const firstVisitSteps = [
  {
    title: 'Conversamos',
    description:
      'O que se passa, desde quando, e o que gostava de voltar a fazer.',
  },
  {
    title: 'Medimos o movimento',
    description:
      'Com um goniómetro: dois braços num eixo, que mostram até onde a articulação abre. É ele que está no nosso símbolo.',
  },
  {
    title: 'Combinamos o plano',
    description:
      'Explicamos o que encontrámos, em palavras simples, e decidimos consigo os próximos passos.',
  },
]

export function FirstVisitSection() {
  return (
    <section
      aria-labelledby="primeira-consulta"
      className="relative field-dark lg:min-h-170"
    >
      <div className="hinge-frame h-72 md:h-112 lg:absolute lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[56%]">
        <Photo
          photo={homePhotos.kneeHands}
          sizes="(min-width: 64rem) 56vw, 100vw"
          className="size-full object-cover object-[70%_50%] hinge-cut-right"
        />
      </div>
      <Container className="py-12 lg:py-24">
        <div className="lg:ml-[56%] lg:pl-4">
          <h2
            id="primeira-consulta"
            className="mb-10 font-display text-heading-2"
          >
            Como corre a primeira consulta
          </h2>
          <ol className="flex flex-col gap-8">
            {firstVisitSteps.map(({ title, description }) => (
              <li key={title}>
                <h3 className="mb-1 text-heading-3 text-accent">{title}</h3>
                <p className="max-w-reading">{description}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-reading text-ink-muted">
            Não precisa de receita médica. Se tiver exames ou relatórios,
            traga-os.
          </p>
        </div>
      </Container>
    </section>
  )
}
