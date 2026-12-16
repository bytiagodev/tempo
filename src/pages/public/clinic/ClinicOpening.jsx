import { Container } from '@/components/Container'
import { Photo } from '@/components/Photo'
import { clinicPhotos } from '@/lib/clinicPhotos'
import { clinicPage } from '@/lib/publicPages'

export function ClinicOpening() {
  return (
    <>
      <section className="field-accent">
        <Container className="grid items-end gap-x-16 gap-y-6 pt-8 pb-10 lg:grid-cols-[7fr_5fr] lg:pt-14 lg:pb-14">
          <h1 className="font-display text-heading-1">{clinicPage.label}</h1>
          <p className="max-w-reading text-lead">
            Fisioterapia nos Carvalhos, em Vila Nova de Gaia. Cada consulta
            começa por ver como a pessoa se mexe.
          </p>
        </Container>
      </section>
      <Photo
        photo={clinicPhotos.roomTreatment}
        sizes="100vw"
        isFirstScreen
        className="block h-[min(18rem,62vw)] w-full object-cover object-[50%_38%] md:h-112 lg:h-[max(min(45rem,50vw),44vw)] min-[100rem]:object-[50%_29%]"
      />
    </>
  )
}
