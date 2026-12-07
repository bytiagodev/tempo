import photoSmall from '@/assets/physiotherapist-band-exercise-640.jpg'
import photoMedium from '@/assets/physiotherapist-band-exercise-960.jpg'
import photoLarge from '@/assets/physiotherapist-band-exercise-1280.jpg'
import { BookingLink } from '@/components/BookingLink'
import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { PageMetadata } from '@/components/PageMetadata'
import { PhoneLink } from '@/components/PhoneLink'
import { Section } from '@/components/Section'
import { panelHeadingClasses } from '@/lib/headingClasses'
import { buildPageTitle } from '@/lib/pageTitle'
import { joanaPage } from '@/lib/publicPages'

const licenceNumber = '00000'

const licenceRegisterUrl =
  'https://ordemdosfisioterapeutas.pt/pt/fisioterapeutas-inscritos-na-ordem/'

const workingPrinciples = [
  {
    title: 'Primeiro, avaliar',
    description:
      'Antes de decidir o que fazer, a Joana ouve o que se passa e vê como a pessoa se mexe.',
  },
  {
    title: 'Um plano que se percebe',
    description:
      'Em palavras de todos os dias, a Joana diz o que encontrou e o que propõe. Os passos seguintes decidem-se em conjunto.',
  },
  {
    title: 'Sempre com ela',
    description:
      'Da avaliação à última sessão, é a Joana. As dúvidas que surgem pelo caminho vão para quem conhece o caso desde o início.',
  },
  {
    title: 'Quando é caso para um médico',
    description:
      'A fisioterapia não serve para tudo. Se a Joana vir que o assunto é para um médico, diz isso com clareza.',
  },
]

export function JoanaPage() {
  return (
    <>
      <PageMetadata
        title={buildPageTitle(joanaPage.label)}
        description="Joana Sarmento, fisioterapeuta há cerca de dez anos. Veja o percurso dela e como trabalha, antes de marcar."
      />
      <Introduction />
      <Background />
      <HowSheWorks />
      <BookOrCall />
    </>
  )
}

function Introduction() {
  return (
    <Container className="grid items-center gap-8 pt-6 pb-12 sm:py-16 lg:grid-cols-2 lg:gap-12">
      <div>
        <h1 className="mb-4 font-serif text-heading-1 font-semibold">
          {joanaPage.label}
        </h1>
        <p className="mb-6 max-w-reading text-lead">
          Antes de marcar, para si ou para um familiar, faz sentido saber com
          quem vai ser. Na Tempo, nos Carvalhos, é com a fisioterapeuta
          Joana&nbsp;Sarmento.
        </p>
        <BookingLink />
      </div>
      <ExercisePhoto />
    </Container>
  )
}

function ExercisePhoto() {
  return (
    <img
      src={photoLarge}
      srcSet={`${photoSmall} 640w, ${photoMedium} 960w, ${photoLarge} 1280w`}
      sizes="(min-width: 64rem) 34rem, 92vw"
      width={1280}
      height={853}
      fetchPriority="high"
      alt="Fisioterapeuta de farda azul apoia o braço de um homem que faz um exercício com uma banda elástica"
      className="h-auto w-full rounded-card"
    />
  )
}

function Background() {
  return (
    <Section heading="O percurso" background="alt">
      <div className="grid items-start gap-8 md:grid-cols-2 lg:gap-12">
        <div className="flex max-w-reading flex-col gap-4">
          <p>
            A Joana tem cerca de dez anos de experiência como fisioterapeuta.
            Uma parte deles foi numa clínica maior, no Porto.
          </p>
          <p>Depois, abriu o seu próprio espaço: a Tempo.</p>
        </div>
        <ProfessionalLicence />
      </div>
    </Section>
  )
}

function ProfessionalLicence() {
  return (
    <div className="rounded-card bg-accent p-4 sm:p-6">
      <h3 className={`mb-3 ${panelHeadingClasses.public}`}>
        Cédula profissional
      </h3>
      <p className="mb-3 text-heading-3 font-bold tabular-nums">
        N.º {licenceNumber}
      </p>
      <p className="mb-2">
        A Ordem dos Fisioterapeutas tem um registo público, onde qualquer pessoa
        pode confirmar a inscrição de um fisioterapeuta.
      </p>
      <Link href={licenceRegisterUrl} className="inline-block py-2">
        Consultar o registo da Ordem
      </Link>
    </div>
  )
}

function HowSheWorks() {
  return (
    <Section heading="Como trabalha">
      <div className="grid gap-6 sm:grid-cols-2 lg:gap-x-12 lg:gap-y-8">
        {workingPrinciples.map(({ title, description }) => (
          <div key={title} className="border-t-4 border-primary pt-4">
            <h3 className={`mb-2 ${panelHeadingClasses.public}`}>{title}</h3>
            <p>{description}</p>
          </div>
        ))}
      </div>
    </Section>
  )
}

function BookOrCall() {
  return (
    <Section heading="Marcar com a Joana" background="alt">
      <p className="mb-6 max-w-reading">
        Quem preferir falar primeiro pode ligar durante o horário de abertura.
      </p>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <BookingLink />
        <p>
          Ou ligue para o <PhoneLink className="inline-block py-2 font-bold" />
        </p>
      </div>
    </Section>
  )
}
