import { Link } from '@/components/Link'
import { Section } from '@/components/Section'
import { formatPrice } from '@/lib/money'
import { practice } from '@/lib/practice'
import { clinicPage, pricesContactPage } from '@/lib/publicPages'
import { team } from '@/lib/team'

export function ClinicSection({ services, offersPack = true }) {
  return (
    <Section background="accent">
      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[7fr_5fr]">
        <div>
          <h2 className="mb-8 max-w-[14ch] font-display text-heading-1">
            Escolha com quem marcar
          </h2>
          <ul className="mb-6 flex flex-col gap-6">
            {team.map(({ name, role, background }) => (
              <li key={name} className="max-w-reading">
                <h3 className="text-heading-3">{name}</h3>
                <p>
                  {role}. {background}
                </p>
              </li>
            ))}
          </ul>
          <Link to={clinicPage.path} className="inline-block py-3">
            Conhecer a clínica
          </Link>
        </div>
        <div className="flex flex-col gap-12">
          <Prices services={services} offersPack={offersPack} />
          <div>
            <h2 className="mb-2 text-heading-3">Como chegar</h2>
            <p>{practice.gettingThere}</p>
          </div>
        </div>
      </div>
    </Section>
  )
}

function Prices({ services, offersPack }) {
  return (
    <div>
      <h2 className="mb-3 text-heading-3">Preços</h2>
      <dl className="min-h-26">
        {services.map(({ id, name, duration_minutes, price_cents }) => (
          <div key={id} className="mb-2 flex items-baseline justify-between">
            <dt>
              {name}, {duration_minutes} min
            </dt>
            <dd className="font-display text-heading-2 tabular-nums">
              {formatPrice(price_cents)}
            </dd>
          </div>
        ))}
      </dl>
      <Link to={pricesContactPage.path} className="inline-block py-3">
        {offersPack
          ? 'Pack de sessões, pagamento e seguros'
          : 'Preços, pagamento e seguros'}
      </Link>
    </div>
  )
}
