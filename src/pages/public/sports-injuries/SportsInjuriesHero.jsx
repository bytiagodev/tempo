import { Container } from '@/components/Container'
import { Photo } from '@/components/Photo'
import { sportsInjuriesPage } from '@/lib/publicPages'
import { sportsInjuriesPhotos } from '@/lib/sportsInjuriesPhotos'
import { NextFreeTimes } from '@/pages/public/sports-injuries/NextFreeTimes'

export function SportsInjuriesHero({ firstVisit, isLoading }) {
  return (
    <section className="field-accent">
      <Container className="pt-8 pb-6 lg:pt-14 lg:pb-10">
        <h1 className="mb-4 font-display text-heading-1">
          {sportsInjuriesPage.label}
        </h1>
        <p className="max-w-reading text-lead">
          Diga-nos a que treino quer voltar. A avaliação mostra o que falta para
          lá chegar.
        </p>
      </Container>
      <div className="lg:relative">
        <Container className="pb-10 lg:flex lg:min-h-[clamp(30rem,31vw,42rem)] lg:items-center lg:justify-end lg:py-6">
          <NextFreeTimes firstVisit={firstVisit} isLoading={isLoading} />
        </Container>
        <div className="angle-frame h-[min(18rem,62vw)] md:h-112 lg:absolute lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[58%] xl:w-[calc(50vw+10rem)]">
          <Photo
            photo={sportsInjuriesPhotos.guidedExercise}
            sizes="(min-width: 64rem) 62vw, 100vw"
            isFirstScreen
            className="size-full object-cover object-[30%_30%] angle-cut-right"
          />
        </div>
      </div>
    </section>
  )
}
