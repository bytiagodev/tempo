import { BookingLink } from '@/components/BookingLink'
import { ButtonLink } from '@/components/ButtonLink'
import { ClosingQuestions } from '@/components/ClosingQuestions'
import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { OpeningHoursList } from '@/components/OpeningHoursList'
import { PageMetadata } from '@/components/PageMetadata'
import { PhoneLink } from '@/components/PhoneLink'
import { Section } from '@/components/Section'
import { panelHeadingClasses } from '@/lib/headingClasses'
import { practice } from '@/lib/practice'
import { buildPageTitle } from '@/lib/pageTitle'
import { chronicPainPage, pricesContactPage } from '@/lib/publicPages'

const everydaySituations = [
  'As escadas, a subir ou a descer, passaram a custar.',
  'Levantar-se de uma cadeira ou sair do carro demora mais do que antes.',
  'As costas doem há meses, uns dias mais, outros menos.',
  'As caminhadas e as idas às compras ficaram mais curtas por causa da dor.',
  'Vestir um casaco ou chegar a uma prateleira alta faz doer o ombro.',
]

const firstSessionSteps = [
  {
    title: 'Conversa',
    description:
      'Sobre o que dói, desde quando e o que a dor tem tornado difícil. Também sobre aquilo que se quer voltar a fazer com mais facilidade, como dar um passeio ou tratar do jardim.',
  },
  {
    title: 'Observação',
    description:
      'A Joana observa a forma de andar, de se sentar e de se levantar. Ninguém tem de fazer mais do que consegue nesse dia.',
  },
  {
    title: 'Plano',
    description:
      'A Joana explica o que encontrou, em palavras simples, e combina os próximos passos. Se vir que é preciso consultar um médico, a Joana diz.',
  },
]

const laterSessionParts = [
  {
    title: 'No início',
    description:
      'Conta-se como correram os dias desde a última vez: o que custou e o que foi mais fácil.',
  },
  {
    title: 'Durante a sessão',
    description:
      'Há movimento e exercício, ligados aos gestos que fazem falta no dia a dia e ajustados à forma como o corpo está nesse dia.',
  },
  {
    title: 'Com que frequência',
    description:
      'Combina-se depois da avaliação e revê-se ao longo do tempo, conforme o que for preciso.',
  },
]

const questions = [
  {
    question: 'Posso acompanhar a minha mãe na sessão?',
    answer:
      'Sim, se a sua mãe quiser. O mesmo vale para o seu pai ou para outro familiar.',
  },
  {
    question: 'Quantas vezes por semana?',
    answer:
      'Não há um número igual para toda a gente. Combina-se depois da avaliação, também de acordo com os dias e as horas que dão jeito, e pode mudar com o tempo.',
  },
  {
    question: 'O seguro comparticipa?',
    answer:
      'A Tempo não tem acordos com seguradoras. Paga-se a sessão e recebe-se uma fatura-recibo. Para saber se há reembolso e o que é preciso entregar, pergunte à seguradora, de preferência antes da primeira sessão.',
  },
]

export function ChronicPainPage() {
  return (
    <>
      <PageMetadata
        title={buildPageTitle(chronicPainPage.label)}
        description="Uma dor que dura há meses muda os dias. A Joana avalia e trata, com menos dor e dias mais fáceis como objetivo."
      />
      <Introduction />
      <WhenToCome />
      <FirstSession />
      <LaterSessions />
      <ClosingQuestions questions={questions} />
      <TalkFirst />
    </>
  )
}

function Introduction() {
  return (
    <Container className="grid items-start gap-8 pt-6 pb-12 sm:py-16 lg:grid-cols-[3fr_2fr] lg:gap-12">
      <div>
        <h1 className="mb-4 font-serif text-heading-1 font-semibold">
          {chronicPainPage.label}
        </h1>
        <p className="mb-3 max-w-reading text-lead">
          Uma dor que dura há meses muda os dias: o que era simples passa a
          custar. A Joana avalia e trata, com um objetivo: menos dor e dias mais
          fáceis.
        </p>
        <p className="mb-6 max-w-reading">
          Procura ajuda para a sua mãe ou para o seu pai? Comece por uma
          chamada.
        </p>
        <CallOrBook />
      </div>
      <div className="rounded-card bg-accent p-4 sm:p-6">
        <h2 className={`mb-3 ${panelHeadingClasses.public}`}>Quando ligar</h2>
        <OpeningHoursList />
      </div>
    </Container>
  )
}

function WhenToCome() {
  return (
    <Section heading="Quando pode valer a pena vir" background="alt">
      <ul className="mb-8 max-w-reading divide-y divide-border-strong border-y border-border-strong">
        {everydaySituations.map((situation) => (
          <li key={situation} className="py-4 text-lead">
            {situation}
          </li>
        ))}
      </ul>
      <p className="max-w-reading">
        O que se passa é diferente? Ligue para o <PhoneLink /> e pergunte.
      </p>
    </Section>
  )
}

function FirstSession() {
  return (
    <Section heading="A primeira sessão">
      <ol className="flex max-w-reading flex-col gap-8">
        {firstSessionSteps.map(({ title, description }, index) => (
          <li key={title} className="flex gap-4">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-pill bg-primary font-bold text-surface tabular-nums"
            >
              {index + 1}
            </span>
            <div>
              <h3 className={`mb-2 ${panelHeadingClasses.public}`}>{title}</h3>
              <p>{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}

function LaterSessions() {
  return (
    <Section heading="As sessões seguintes" background="alt">
      <p className="mb-8 max-w-reading">
        São todas com a Joana, por isso não é preciso contar a mesma história a
        uma pessoa diferente de cada vez.
      </p>
      <div className="grid gap-6 md:grid-cols-3">
        {laterSessionParts.map(({ title, description }) => (
          <div key={title} className="border-t-4 border-primary pt-4">
            <h3 className={`mb-2 ${panelHeadingClasses.public}`}>{title}</h3>
            <p>{description}</p>
          </div>
        ))}
      </div>
      <p className="mt-8">
        <Link to={pricesContactPage.path} className="inline-block py-2">
          Veja os preços e como chegar.
        </Link>
      </p>
    </Section>
  )
}

function TalkFirst() {
  return (
    <Section heading="Falar antes de decidir" background="alt">
      <p className="mb-6 max-w-reading">
        Ligue durante o horário de abertura e pergunte o que quiser saber sobre
        as sessões. Se já decidiu, também pode marcar online.
      </p>
      <CallOrBook />
    </Section>
  )
}

function CallOrBook() {
  return (
    <div className="flex flex-wrap gap-3">
      <ButtonLink href={practice.phone.href} className="tabular-nums">
        Ligar para o {practice.phone.label}
      </ButtonLink>
      <BookingLink variant="secondary" />
    </div>
  )
}
