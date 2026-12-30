import { BookingLink } from '@/components/BookingLink'
import { Container } from '@/components/Container'
import { PhoneLink } from '@/components/PhoneLink'
import { pricesContactPage } from '@/lib/publicPages'
import { PriceList } from '@/pages/public/prices-contact/PriceList'

export function PricesOpening({ services }) {
  return (
    <section className="field-accent">
      <Container className="grid gap-x-16 gap-y-8 pt-8 pb-12 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr] lg:pt-14 lg:pb-16">
        <h1 className="font-display text-heading-1">
          {pricesContactPage.label}
        </h1>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {services === null && <PricesUnavailable />}
          {services?.length === 0 && (
            <p className="text-lead">Não há serviços ativos.</p>
          )}
          {services?.length > 0 && <PriceList services={services} />}
        </div>
        <div className="lg:col-start-1 lg:row-start-2 lg:self-end">
          <p className="mb-6 max-w-reading text-lead">
            Pode pagar em numerário, por Multibanco ou MB Way.
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <BookingLink />
            <p>
              Ou <PhoneLink className="font-bold" />
            </p>
          </div>
        </div>
      </Container>
    </section>
  )
}

function PricesUnavailable() {
  return (
    <p className="max-w-reading text-lead">
      Não foi possível carregar os preços agora. Para os saber,{' '}
      <PhoneLink className="font-bold" />.
    </p>
  )
}
