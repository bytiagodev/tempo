import { useLoaderData } from 'react-router'
import { BookingLink } from '@/components/BookingLink'
import { Card } from '@/components/Card'
import { ClosingQuestions } from '@/components/ClosingQuestions'
import { ContactSection } from '@/components/ContactSection'
import { Container } from '@/components/Container'
import { PageMetadata } from '@/components/PageMetadata'
import { PhoneLink } from '@/components/PhoneLink'
import { Section } from '@/components/Section'
import { panelHeadingClasses } from '@/lib/headingClasses'
import { formatPrice } from '@/lib/money'
import { formatAreasServed } from '@/lib/practice'
import { buildPageTitle } from '@/lib/pageTitle'
import { pricesContactPage } from '@/lib/publicPages'
import { comparePackWithSingleSessions } from '@/lib/services'

const waysToArrive = [
  {
    title: 'Sem degraus',
    description: 'É no rés do chão. Para entrar, não há escadas a subir.',
  },
  {
    title: 'De carro',
    description: 'Há estacionamento na rua, ali perto.',
  },
  {
    title: 'De autocarro',
    description: 'Há uma paragem perto, para fazer o resto a pé.',
  },
]

const questions = [
  {
    question: 'Tenho de comprar o pack logo no início?',
    answer:
      'Não. As sessões podem pagar-se uma a uma. A frequência das sessões combina-se depois da avaliação. Nessa altura, já pode decidir se o pack lhe convém.',
  },
  {
    question: 'Posso marcar para a minha mãe ou para o meu pai?',
    answer:
      'Sim. Marque em nome de quem vai à consulta, online ou por telefone.',
  },
  {
    question: 'O que devo levar à primeira consulta?',
    answer:
      'Roupa que deixe mexer à vontade. Se houver exames ou relatórios sobre o problema, leve-os também.',
  },
]

export function PricesContactFallback() {
  return (
    <Container className="pt-4 pb-12 sm:py-16">
      <h1 className="mb-3 font-serif text-heading-1 font-semibold sm:mb-6">
        {pricesContactPage.label}
      </h1>
      <p role="status">A carregar os preços.</p>
    </Container>
  )
}

export function PricesContactPage() {
  const { services } = useLoaderData()

  return (
    <>
      <PageMetadata
        title={buildPageTitle(pricesContactPage.label)}
        description="Preços da avaliação inicial, das sessões e do pack de 10 sessões, com as formas de pagamento, seguros, como chegar e horário."
      />
      <Container className="grid items-start gap-12 pt-4 pb-12 sm:py-16 lg:grid-cols-[3fr_2fr]">
        <div>
          <h1 className="mb-3 font-serif text-heading-1 font-semibold sm:mb-6">
            {pricesContactPage.label}
          </h1>
          {services ? <PriceList services={services} /> : <PricesUnavailable />}
          <p className="mb-6 max-w-reading">
            Pode pagar em numerário, por Multibanco ou MB Way.
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <BookingLink />
            <p>
              Ou ligue para o{' '}
              <PhoneLink className="inline-block py-2 font-bold" />
            </p>
          </div>
        </div>
        <HealthInsurance />
      </Container>
      <GettingThere />
      <ClosingQuestions questions={questions} />
      <ContactSection background="alt" />
    </>
  )
}

function PricesUnavailable() {
  return (
    <p className="mb-6 max-w-reading text-lead">
      Não foi possível carregar os preços agora. Para os saber, ligue para o{' '}
      <PhoneLink className="inline-block py-2 font-bold" />.
    </p>
  )
}

function PriceList({ services }) {
  return (
    <ul className="mb-6 max-w-reading divide-y divide-border-strong border-y border-border-strong">
      {services.map((service) => (
        <PriceListItem
          key={service.id}
          service={service}
          packComparison={comparePackWithSingleSessions(service, services)}
        />
      ))}
    </ul>
  )
}

function PriceListItem({ service, packComparison }) {
  const { name, description, duration_minutes, session_count, price_cents } =
    service
  const duration =
    session_count > 1
      ? `${session_count} sessões de ${duration_minutes} min`
      : `${duration_minutes} min`

  return (
    <li className="py-3 sm:py-4">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-lead font-bold">{name}</span>
        <span className="text-heading-3 font-bold whitespace-nowrap tabular-nums">
          {formatPrice(price_cents)}
        </span>
      </div>
      <p>
        {duration}
        {description && `. ${description}`}
      </p>
      {packComparison && (
        <p>
          Fica a {formatPrice(packComparison.sessionPriceCents)} por sessão:
          menos {formatPrice(packComparison.savingCents)} do que pagar uma a
          uma.
        </p>
      )}
    </li>
  )
}

function HealthInsurance() {
  return (
    <Card headingLevel={2} heading="Seguro de saúde">
      <div className="flex flex-col gap-4">
        <p>
          A Tempo não tem acordos com seguradoras. Paga-se a consulta e
          recebe-se uma fatura-recibo.
        </p>
        <p>
          Para saber se há reembolso, pergunte à seguradora, de preferência
          antes da primeira consulta.
        </p>
        <p>
          Para marcar não precisa de receita médica, mas a seguradora pode pedir
          uma para reembolsar.
        </p>
      </div>
    </Card>
  )
}

function GettingThere() {
  return (
    <Section heading="Como chegar" background="alt">
      <p className="mb-8 max-w-reading text-lead">
        {`A Tempo fica nos Carvalhos e serve ${formatAreasServed()}.`}
      </p>
      <div className="grid gap-6 md:grid-cols-3">
        {waysToArrive.map(({ title, description }) => (
          <div key={title} className="border-t-4 border-primary pt-4">
            <h3 className={`mb-2 ${panelHeadingClasses.public}`}>{title}</h3>
            <p>{description}</p>
          </div>
        ))}
      </div>
    </Section>
  )
}
