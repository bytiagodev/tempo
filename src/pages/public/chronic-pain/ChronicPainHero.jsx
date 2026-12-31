import { Container } from '@/components/Container'
import { Photo } from '@/components/Photo'
import { chronicPainPhotos } from '@/lib/chronicPainPhotos'
import { chronicPainPage } from '@/lib/publicPages'
import { BookOrViewContacts } from '@/pages/public/chronic-pain/BookOrViewContacts'

export function ChronicPainHero() {
  return (
    <section className="relative border-t border-border">
      <Container className="flex flex-col justify-center pt-8 pb-10 text-lead lg:py-14 xl:min-h-[clamp(25rem,28vw,34rem)]">
        <div className="max-w-[42ch] xl:w-[46%]">
          <h1 className="mb-5 font-display text-heading-1">
            {chronicPainPage.label}
          </h1>
          <p className="mb-3">
            Custa-lhe subir escadas ou levantar-se de uma cadeira?
          </p>
          <p className="mb-6">Pode marcar para si ou para um familiar.</p>
          <BookOrViewContacts />
        </div>
      </Container>
      <div className="angle-frame h-[min(18rem,62vw)] md:h-112 lg:h-136 xl:absolute xl:inset-y-0 xl:right-0 xl:h-auto xl:w-[min(50vw+7rem,50vw+10.6rem-var(--spacing-gutter))]">
        <Photo
          photo={chronicPainPhotos.neckAssessment}
          sizes="(min-width: 80rem) 72vw, 100vw"
          isFirstScreen
          className="size-full object-cover object-[50%_40%] angle-cut-left xl:object-[50%_10%]"
        />
      </div>
    </section>
  )
}
