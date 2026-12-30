import { Link } from 'react-router'
import { BookingLink } from '@/components/BookingLink'
import { Container } from '@/components/Container'
import { Photo } from '@/components/Photo'
import { homePhotos } from '@/lib/homePhotos'
import { formatPrice } from '@/lib/money'

export function HomeHero({ firstVisit }) {
  const { service, freeTimes } = firstVisit
  const [nextFreeTime] = freeTimes

  return (
    <section className="relative isolate border-t border-border">
      <Container className="relative z-10 flex flex-col justify-center py-7 lg:min-h-[clamp(26.25rem,48vw,32.5rem)] lg:py-12">
        <div className="lg:w-[58%] 2xl:w-3/5">
          <h1 className="mb-4 font-display text-display max-sm:text-[clamp(1.875rem,8.7vw,2.125rem)]">
            <span className="block">Fisioterapia</span> nos Carvalhos
          </h1>
          <p className="max-w-[35ch] text-lead">
            Na primeira consulta, avaliamos o movimento e combinamos consigo um
            plano.
          </p>
          <div className="mt-5 w-fit max-w-full border-t border-border pt-3 lg:mt-7 lg:pt-4">
            <div className="mb-3 min-h-6">
              {service && (
                <p className="flex flex-wrap gap-x-3 text-body-ui">
                  <strong>{service.name}</strong>
                  <span className="text-ink-muted tabular-nums">
                    {service.duration_minutes} min,{' '}
                    {formatPrice(service.price_cents)}
                  </span>
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-5">
              <BookingLink density="compact" />
              {nextFreeTime && <NextFreeTime freeTime={nextFreeTime} />}
            </div>
          </div>
        </div>
      </Container>
      <div className="angle-frame relative h-[clamp(11.25rem,52vw,18rem)] overflow-hidden before:absolute before:inset-0 before:bg-accent before:angle-cut-left lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[48%]">
        <Photo
          photo={homePhotos.kneeAssessment}
          sizes="(min-width: 64rem) 48vw, 100vw"
          isFirstScreen
          className="absolute top-0 right-0 h-full w-[calc(100%-1.5rem)] object-cover object-[48%_23%] angle-cut-left lg:w-[calc(100%-3.375rem)] lg:object-[0%_20%] min-[100rem]:object-[0%_10%]"
        />
      </div>
    </section>
  )
}

function NextFreeTime({ freeTime: { path, dayLabel, time } }) {
  return (
    <Link
      to={path}
      className="group flex min-h-12 flex-col justify-center rounded-control text-action-ink"
    >
      <span className="text-small text-ink-muted">Próxima vaga</span>{' '}
      <span className="text-body-ui font-bold tabular-nums underline underline-offset-4 group-hover:decoration-3">
        {dayLabel}, {time}
      </span>
    </Link>
  )
}
