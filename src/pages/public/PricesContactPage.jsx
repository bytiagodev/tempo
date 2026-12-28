import { useLoaderData } from 'react-router'
import { ClosingQuestions } from '@/components/ClosingQuestions'
import { Container } from '@/components/Container'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { pricesContactPage } from '@/lib/publicPages'
import { offersPack } from '@/lib/services'
import { ContactDetails } from '@/pages/public/prices-contact/ContactDetails'
import { HealthInsurance } from '@/pages/public/prices-contact/HealthInsurance'
import { PricesOpening } from '@/pages/public/prices-contact/PricesOpening'

const packQuestion = {
  question: 'Tenho de comprar o pack logo no início?',
  answer:
    'Não. As sessões podem pagar-se uma a uma. A frequência das sessões combina-se depois da avaliação. Nessa altura, já pode decidir se o pack lhe convém.',
}

const questions = [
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
      <h1 className="mb-3 font-display text-heading-1 sm:mb-6">
        {pricesContactPage.label}
      </h1>
      <p role="status">A carregar os preços.</p>
    </Container>
  )
}

export function PricesContactPage() {
  const { services } = useLoaderData()
  const hidesPack = services !== null && !offersPack(services)

  return (
    <>
      <PageMetadata
        title={buildPageTitle(pricesContactPage.label)}
        description="Preços da avaliação inicial, das sessões e do pack de 10 sessões, com as formas de pagamento, seguros, como chegar e horário."
        path={pricesContactPage.path}
      />
      <PricesOpening services={services} />
      <HealthInsurance />
      <ClosingQuestions
        questions={hidesPack ? questions : [packQuestion, ...questions]}
      />
      <ContactDetails />
    </>
  )
}
