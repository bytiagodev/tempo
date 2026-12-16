import { Link } from '@/components/Link'
import { Section } from '@/components/Section'
import { formatAreasServed, practice } from '@/lib/practice'
import { pricesContactPage } from '@/lib/publicPages'

export function GettingThere() {
  return (
    <Section aria-labelledby="como-chegar-a-clinica">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[5fr_7fr]">
        <h2 id="como-chegar-a-clinica" className="font-display text-heading-1">
          Como chegar
        </h2>
        <div className="flex max-w-reading flex-col gap-4 text-lead">
          <p>{practice.gettingThere}</p>
          <p>{`A Tempo serve ${formatAreasServed()}.`}</p>
          <address className="font-bold not-italic">{practice.address}</address>
          <p className="text-body">
            <Link to={pricesContactPage.path} className="inline-block py-3">
              Horário e contactos
            </Link>
          </p>
        </div>
      </div>
    </Section>
  )
}
