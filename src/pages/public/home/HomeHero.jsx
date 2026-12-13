import { useState } from 'react'
import { Link, useNavigationType } from 'react-router'
import { BookingLink } from '@/components/BookingLink'
import { Container } from '@/components/Container'
import { Photo } from '@/components/Photo'
import { bookingPath } from '@/lib/bookingSteps'
import { classNames } from '@/lib/classNames'
import { homePhotos } from '@/lib/homePhotos'

export function HomeHero({ firstVisit }) {
  return (
    <section className="relative field-accent">
      <Container className="relative z-10 pt-8 pb-6 lg:absolute lg:inset-x-0 lg:bottom-[calc(5.5rem+2.5rem)] lg:py-0">
        <h1 className="mb-4 font-display text-display md:max-lg:text-[3.5rem]">
          <span className="block">Começamos</span>{' '}
          <span className="block">por ver como</span>{' '}
          <span className="block">se mexe.</span>
        </h1>
        <p className="mb-5 text-lead">
          Fisioterapia nos Carvalhos, em Vila&nbsp;Nova&nbsp;de&nbsp;Gaia.
        </p>
        <BookingLink />
      </Container>
      <OpeningHinge>
        <NextFreeTime firstVisit={firstVisit} />
      </OpeningHinge>
    </section>
  )
}

function OpeningHinge({ children }) {
  const navigationType = useNavigationType()
  const [opensOnLoad] = useState(navigationType === 'POP')

  return (
    <div className="hinge-stage">
      <div className="hinge-frame hinge-stage-photo">
        <Photo
          photo={homePhotos.kneeAssessment}
          sizes="(min-width: 64rem) 62vw, 90vw"
          isFirstScreen
          className="size-full object-cover object-[0%_50%] hinge-cut-left lg:object-[60%_50%]"
        />
      </div>
      <div className="hinge-stage-bar left-0 field-dark">{children}</div>
      <div
        aria-hidden="true"
        className={classNames(
          'hinge-stage-bar hinge-stage-arm hinge-arm bg-dark',
          opensOnLoad && 'motion-safe:animate-hinge-open',
        )}
      >
        <span className="absolute top-[28%] right-[calc(var(--bar-size)*0.28)] size-[calc(var(--bar-size)*0.44)] rounded-pill bg-accent" />
      </div>
    </div>
  )
}

function NextFreeTime({ firstVisit }) {
  const { service, freeTimes } = firstVisit
  const [nextFreeTime] = freeTimes

  return (
    <Link
      to={nextFreeTime?.path ?? bookingPath({ serviceId: service?.id })}
      className="flex h-full flex-col justify-center pl-[max(var(--spacing-gutter),calc(50vw-40rem+var(--spacing-gutter)))] underline-offset-4 hover:underline focus-visible:-outline-offset-6"
    >
      <span className="text-small text-ink-muted lg:text-body-ui">
        {nextFreeTime ? 'Próxima vaga' : 'Marcação online'}
      </span>{' '}
      <span className="text-lead leading-tight font-bold tabular-nums lg:text-heading-3 lg:leading-tight">
        {nextFreeTime
          ? `${nextFreeTime.dayLabel}, ${nextFreeTime.time}`
          : 'Ver horários livres'}
      </span>
    </Link>
  )
}
