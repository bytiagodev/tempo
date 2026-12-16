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
          Ninguém tem de fazer mais do que consegue
        </h2>
        <div className="grid gap-x-16 gap-y-10 text-lead md:grid-cols-[7fr_5fr]">
          <div>
            <h3 className="mb-2 text-heading-3 text-accent">
              Na primeira consulta
            </h3>
            <p className="mb-4 max-w-reading">
              Falamos do que dói e do que gostava de voltar a fazer, como dar um
              passeio ou tratar do jardim. Depois vemos a forma de andar, de se
              sentar e de se levantar.
            </p>
            <p className="max-w-reading">
              No fim, explicamos o que encontrámos em palavras simples. Se for
              preciso consultar um médico, dizemos.
            </p>
          </div>
          <div>
            <h3 className="mb-2 text-heading-3 text-accent">
              Nas sessões seguintes
            </h3>
            <p>
              Há movimento e exercício, ligados aos gestos do dia a dia e
              ajustados à forma como o corpo está nesse dia.
            </p>
          </div>
        </div>
      </Container>
    </section>
  )
}
