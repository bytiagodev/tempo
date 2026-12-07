import photoSmall from '@/assets/physiotherapist-supporting-leg-640.jpg'
import photoMedium from '@/assets/physiotherapist-supporting-leg-960.jpg'
import photoLarge from '@/assets/physiotherapist-supporting-leg-1280.jpg'
import { ButtonLink } from '@/components/ButtonLink'
import { Card } from '@/components/Card'
import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { OpeningHoursList } from '@/components/OpeningHoursList'
import { Section } from '@/components/Section'
import { panelHeadingClasses } from '@/lib/headingClasses'
import { practice } from '@/lib/practice'
import {
  bookingPage,
  chronicPainPage,
  joanaPage,
  sportsInjuriesPage,
} from '@/lib/publicPages'

export function HomePage() {
  return (
    <>
      <Container className="flex flex-col gap-4 pt-4 pb-8 sm:gap-6 sm:pt-8 lg:gap-12 lg:py-16">
        <div className="grid items-center gap-4 sm:gap-6 lg:grid-cols-2 lg:gap-12">
          <Introduction />
          <TreatmentPhoto />
        </div>
        <TreatmentRoutes />
      </Container>
      <AboutJoana />
      <Essentials />
    </>
  )
}

function Introduction() {
  return (
    <div>
      <h1 className="mb-3 font-serif text-display font-semibold">
        Fisioterapia para quem treina e para quem vive com dor
      </h1>
      <p className="mb-4 max-w-reading text-lead sm:mb-6">
        Nos Carvalhos, quem avalia e quem trata é sempre a mesma pessoa: a
        fisioterapeuta Joana&nbsp;Brandão.
      </p>
      <BookingLink />
    </div>
  )
}

function TreatmentPhoto() {
  return (
    <img
      src={photoLarge}
      srcSet={`${photoSmall} 640w, ${photoMedium} 960w, ${photoLarge} 1280w`}
      sizes="(min-width: 64rem) 42rem, 92vw"
      width={1280}
      height={853}
      fetchPriority="high"
      alt="Fisioterapeuta de farda branca apoia a perna levantada de uma pessoa, com o joelho dobrado"
      className="aspect-2/1 w-full rounded-card object-cover object-[100%_15%] lg:aspect-5/4"
    />
  )
}

function TreatmentRoutes() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:gap-6">
      <RouteCard page={sportsInjuriesPage} heading="Voltar ao treino">
        Uma entorse, uma rotura muscular, um joelho que dói a correr. O objetivo
        é voltar no tempo certo: nem cedo demais, nem mais tarde do que é
        preciso.
      </RouteCard>
      <RouteCard page={chronicPainPage} heading="Viver com menos dor">
        Costas que doem há meses, escadas que já custam a subir. Se procura
        ajuda para a sua mãe ou para o seu pai, veja como são as sessões e o que
        acontece na primeira.
      </RouteCard>
    </div>
  )
}

function RouteCard({ page, heading, children }) {
  return (
    <Card
      headingLevel={2}
      heading={
        <Link to={page.path} className="after:absolute after:inset-0">
          {heading}
        </Link>
      }
      className="relative hover:border-primary"
    >
      <p>{children}</p>
    </Card>
  )
}

function AboutJoana() {
  return (
    <Section heading="Joana Brandão, fisioterapeuta" background="alt">
      <div className="flex max-w-reading flex-col gap-4">
        <p>
          A Joana é fisioterapeuta há cerca de dez anos. Trabalhou numa clínica
          maior, no Porto, antes de abrir a Tempo.
        </p>
        <p>
          Aqui, as sessões são todas com ela. Quem marca sabe quem vai encontrar
          e não tem de contar a mesma história a uma pessoa diferente de cada
          vez.
        </p>
        <p>
          <Link to={joanaPage.path} className="inline-block py-2">
            Conhecer a Joana
          </Link>
        </p>
      </div>
    </Section>
  )
}

function Essentials() {
  return (
    <Section heading="Contactos">
      <div className="grid items-start gap-8 md:grid-cols-2 lg:gap-12">
        <div className="flex flex-col items-start gap-4">
          <p>
            Prefere falar com alguém antes de marcar? Ligue durante o horário de
            abertura.
          </p>
          <address className="not-italic">
            <p className="text-heading-3 font-bold">
              <Link
                href={practice.phone.href}
                className="inline-block py-2 tabular-nums"
              >
                {practice.phone.label}
              </Link>
            </p>
            <p>{practice.address}</p>
          </address>
          <BookingLink />
        </div>
        <div className="rounded-card bg-accent p-4 sm:p-6">
          <h3 className={`mb-3 ${panelHeadingClasses.public}`}>Horário</h3>
          <OpeningHoursList />
        </div>
      </div>
    </Section>
  )
}

function BookingLink() {
  return <ButtonLink to={bookingPage.path}>Marcar consulta</ButtonLink>
}
