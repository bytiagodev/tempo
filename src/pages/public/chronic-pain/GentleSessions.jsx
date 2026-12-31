import { Container } from '@/components/Container'
import { Photo } from '@/components/Photo'
import { chronicPainPhotos } from '@/lib/chronicPainPhotos'

export function GentleSessions() {
  return (
    <section aria-labelledby="como-sao-as-sessoes" className="field-dark">
      <Photo
        photo={chronicPainPhotos.backHands}
        sizes="100vw"
        className="h-auto w-full object-cover xl:h-[max(36rem,27vw)] min-[100rem]:object-[50%_10%]"
      />
      <Container className="py-16 md:py-24">
        <h2
          id="como-sao-as-sessoes"
          className="mb-12 max-w-[18ch] font-display text-heading-1"
        >
          Como são as sessões
        </h2>
        <div className="grid gap-x-16 gap-y-10 text-lead md:grid-cols-[7fr_5fr]">
          <div>
            <h3 className="mb-2 text-heading-3 text-accent">
              Na primeira consulta
            </h3>
            <p className="mb-4 max-w-reading">
              Falamos do que dói e do que gostava de voltar a fazer. Observamos
              gestos como andar, sentar-se e levantar-se.
            </p>
            <p className="max-w-reading">
              Explicamos o que encontrámos e dizemos-lhe se deve consultar um
              médico.
            </p>
          </div>
          <div>
            <h3 className="mb-2 text-heading-3 text-accent">
              Nas sessões seguintes
            </h3>
            <p>
              Praticamos exercícios ligados aos gestos do dia a dia. Ajustamos o
              esforço ao que consegue fazer em cada sessão.
            </p>
          </div>
        </div>
      </Container>
    </section>
  )
}
