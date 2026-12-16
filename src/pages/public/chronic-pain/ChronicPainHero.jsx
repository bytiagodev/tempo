import { Container } from '@/components/Container'
import { OpeningHoursList } from '@/components/OpeningHoursList'
import { Photo } from '@/components/Photo'
import { chronicPainPhotos } from '@/lib/chronicPainPhotos'
import { chronicPainPage } from '@/lib/publicPages'
import { CallOrBook } from '@/pages/public/chronic-pain/CallOrBook'

export function ChronicPainHero() {
  return (
    <section className="relative field-accent xl:min-h-[28vw]">
      <Container className="pt-8 pb-10 text-lead lg:py-14">
        <div className="grid gap-x-12 gap-y-10 md:grid-cols-[7fr_5fr] xl:w-[46%] xl:grid-cols-1">
          <div>
            <h1 className="mb-5 font-display text-heading-1">
              {chronicPainPage.label}
            </h1>
            <p className="mb-4">
              Uma dor que dura há meses muda os dias. O objetivo do tratamento é
              ter menos dor e dias mais fáceis.
            </p>
            <p className="mb-8">
              Procura ajuda para a sua mãe ou para o seu pai? Comece por uma
              chamada.
            </p>
            <CallOrBook />
          </div>
          <div className="md:max-xl:self-end">
            <h2 className="mb-3 text-heading-3">Quando ligar</h2>
            <OpeningHoursList />
          </div>
        </div>
      </Container>
      <div className="angle-frame h-[min(18rem,62vw)] md:h-112 lg:h-136 xl:absolute xl:inset-y-0 xl:right-0 xl:h-auto xl:w-[min(50vw+7rem,50vw+10.6rem-var(--spacing-gutter))]">
        <Photo
          photo={chronicPainPhotos.neckAssessment}
          sizes="(min-width: 80rem) 72vw, 100vw"
          isFirstScreen
          className="size-full object-cover object-[50%_40%] angle-cut-left min-[100rem]:object-[50%_25%]"
        />
      </div>
    </section>
  )
}
