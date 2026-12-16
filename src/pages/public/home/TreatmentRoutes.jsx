import { Link } from 'react-router'
import { Photo } from '@/components/Photo'
import { classNames } from '@/lib/classNames'
import { homePhotos } from '@/lib/homePhotos'
import { chronicPainPage, sportsInjuriesPage } from '@/lib/publicPages'

export function TreatmentRoutes() {
  return (
    <div className="grid gap-y-12 py-16 [--photo-height:16rem] [--photo-overlap:calc(var(--photo-height)/tan(var(--cut-angle))/2-0.5rem)] md:grid-cols-[min(7/12*100%,50%+13rem-var(--spacing-gutter))_1fr] md:py-24 md:[--photo-height:22rem] lg:[--photo-height:max(30rem,24vw)]">
      <TreatmentRoute
        page={sportsInjuriesPage}
        photo={homePhotos.floorExercise}
        photoSizes="(min-width: 48rem) 68vw, 100vw"
        photoClasses="angle-cut-right object-[50%_15%] min-[100rem]:object-[50%_10%]"
        frameClasses="md:-mr-(--photo-overlap)"
        textClasses="md:pr-12 md:pl-[max(var(--spacing-gutter),calc(50vw-40rem+var(--spacing-gutter)))]"
      >
        Uma entorse no jogo, um joelho que dói a correr. Preparamos consigo o
        regresso ao treino, no tempo certo.
      </TreatmentRoute>
      <TreatmentRoute
        page={chronicPainPage}
        photo={homePhotos.backTreatment}
        photoSizes="(min-width: 48rem) 52vw, 100vw"
        photoClasses="angle-cut-left object-[40%_50%] min-[100rem]:object-[40%_35%]"
        frameClasses="md:-ml-(--photo-overlap)"
        textClasses="md:pr-[max(var(--spacing-gutter),calc(50vw-40rem+var(--spacing-gutter)))] md:pl-30"
      >
        Costas que doem há meses, escadas que custam a subir. Para si, para a
        sua mãe ou para o seu pai.
      </TreatmentRoute>
    </div>
  )
}

function TreatmentRoute({
  page,
  photo,
  photoSizes,
  photoClasses,
  textClasses,
  frameClasses,
  children,
}) {
  return (
    <section className="relative">
      <div
        className={classNames('angle-frame h-(--photo-height)', frameClasses)}
      >
        <Photo
          photo={photo}
          sizes={photoSizes}
          className={classNames('size-full object-cover', photoClasses)}
        />
      </div>
      <div className={classNames('px-gutter pt-6', textClasses)}>
        <h2 className="mb-2 font-display text-heading-2">
          <Link
            to={page.path}
            className="rounded-control underline decoration-2 underline-offset-8 after:absolute after:inset-0 hover:decoration-4"
          >
            {page.label}
          </Link>
        </h2>
        <p className="max-w-reading">{children}</p>
      </div>
    </section>
  )
}
