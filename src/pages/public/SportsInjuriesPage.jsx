import { ButtonLink } from '@/components/ButtonLink'
import { ClosingQuestions } from '@/components/ClosingQuestions'
import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { Section } from '@/components/Section'
import { panelHeadingClasses } from '@/lib/headingClasses'
import { practice } from '@/lib/practice'
import { bookingPage, sportsInjuriesPage } from '@/lib/publicPages'

const injuries = [
  {
    name: 'Entorse',
    description: 'Um tornozelo ou um joelho torcido, num apoio ou numa queda.',
  },
  {
    name: 'Rotura muscular',
    description: 'Um músculo que cedeu na coxa, no gémeo ou na virilha.',
  },
  {
    name: 'Joelho que dói a correr',
    description: 'Ao fim de uns quilómetros, a subir ou a descer.',
  },
  {
    name: 'Tendinite',
    description: 'No tendão de Aquiles, no joelho ou no cotovelo.',
  },
  {
    name: 'Dor na canela',
    description: 'A que aparece quando volta a correr ou aumenta a distância.',
  },
  {
    name: 'Dor no ombro',
    description: 'A levantar peso, a nadar ou a servir no ténis.',
  },
]

const returnSteps = [
  {
    title: 'Avaliação',
    description:
      'Primeiro conversa-se sobre o que aconteceu, o desporto que faz e aquilo a que quer voltar. A Joana observa a zona lesionada e a forma como se mexe.',
  },
  {
    title: 'Plano',
    description:
      'A Joana explica o que encontrou e combina consigo os próximos passos, incluindo o que pode continuar a treinar.',
  },
  {
    title: 'Sessões e exercício',
    description:
      'Trabalha-se o que falta: movimento, força e confiança. A exigência dos exercícios sobe à medida que o corpo responde.',
  },
  {
    title: 'Regresso ao treino',
    description:
      'Antes de voltar por inteiro, é altura de experimentar os gestos do seu desporto, como correr, saltar ou mudar de direção.',
  },
]

const questions = [
  {
    question: 'Preciso de receita médica?',
    answer:
      'Não. Pode marcar diretamente, sem receita nem indicação de um médico. Se na avaliação a Joana vir que precisa de um médico, diz-lhe.',
  },
  {
    question: 'Quanto tempo até voltar a treinar?',
    answer:
      'Depende da lesão e do desporto que faz, e sem avaliar não é possível dizer. Com a avaliação feita, saberá o que precisa de conseguir fazer antes de voltar.',
  },
  {
    question: 'O que devo levar?',
    answer:
      'Roupa que deixe mexer e destapar a zona lesionada, como uns calções. Se corre, os ténis com que treina. Se tiver exames ou relatórios sobre a lesão, leve-os também.',
  },
]

export function SportsInjuriesPage() {
  return (
    <>
      <Introduction />
      <TreatedInjuries />
      <ReturnToSport />
      <Availability />
      <ClosingQuestions questions={questions} />
      <BookOrCall />
    </>
  )
}

function Introduction() {
  return (
    <Container className="pt-6 pb-12 sm:py-16">
      <h1 className="mb-4 font-serif text-heading-1 font-semibold">
        {sportsInjuriesPage.label}
      </h1>
      <p className="mb-6 max-w-reading text-lead">
        Um pé torcido num jogo, um músculo que cedeu num sprint, um joelho que
        dói a correr. A Joana avalia, trata e prepara consigo o regresso ao
        treino, no tempo certo.
      </p>
      <BookingLink />
    </Container>
  )
}

function TreatedInjuries() {
  return (
    <Section heading="Lesões que a Joana trata" background="alt">
      <ul className="mb-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {injuries.map(({ name, description }) => (
          <li key={name} className="border-t border-border-strong pt-3">
            <h3 className="font-bold">{name}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ul>
      <p className="max-w-reading">
        Não vê aqui a sua lesão? Ligue para o <PhoneLink /> e pergunte.
      </p>
    </Section>
  )
}

function ReturnToSport() {
  return (
    <Section heading="Da lesão ao regresso">
      <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {returnSteps.map(({ title, description }, index) => (
          <li key={title}>
            <span
              aria-hidden="true"
              className="mb-3 flex size-10 items-center justify-center rounded-pill bg-primary font-bold text-surface tabular-nums"
            >
              {index + 1}
            </span>
            <h3 className={`mb-2 ${panelHeadingClasses.public}`}>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ol>
    </Section>
  )
}

function Availability() {
  return (
    <Section heading="Para quando há vaga?" background="alt">
      <div className="flex max-w-reading flex-col gap-4">
        <p>
          A marcação online mostra os horários livres, para escolher o dia e a
          hora que lhe dão jeito.
        </p>
        <p>
          Se preferir falar com alguém, ligue durante o horário de abertura.
        </p>
      </div>
    </Section>
  )
}

function BookOrCall() {
  return (
    <Section heading="Começar pela avaliação" background="alt">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <BookingLink />
        <p>
          Ou ligue para o <PhoneLink className="inline-block py-2 font-bold" />
        </p>
      </div>
    </Section>
  )
}

function BookingLink() {
  return <ButtonLink to={bookingPage.path}>Marcar consulta</ButtonLink>
}

function PhoneLink({ className = '' }) {
  return (
    <Link
      href={practice.phone.href}
      className={`whitespace-nowrap tabular-nums ${className}`}
    >
      {practice.phone.label}
    </Link>
  )
}
