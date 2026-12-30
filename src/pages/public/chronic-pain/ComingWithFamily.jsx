import { Link } from '@/components/Link'
import { Section } from '@/components/Section'
import { practice } from '@/lib/practice'
import { pricesContactPage } from '@/lib/publicPages'

export function ComingWithFamily() {
  return (
    <Section aria-labelledby="vir-com-a-familia">
      <h2 id="vir-com-a-familia" className="mb-10 text-heading-3 md:mb-12">
        Se vem com a sua mãe ou com o seu pai
      </h2>
      <div className="grid gap-x-16 gap-y-12 text-lead lg:grid-cols-[7fr_5fr]">
        <div className="flex flex-col gap-12">
          <MainAnswer title="Pode acompanhar a sessão">
            Se a sua mãe ou o seu pai quiser, pode ficar na sala.
          </MainAnswer>
          <MainAnswer title="Pode ser sempre a mesma pessoa">
            Ao marcar, escolha quem já acompanha a sua mãe ou o seu pai.
          </MainAnswer>
        </div>
        <div className="flex flex-col gap-8">
          <PracticalAnswer title="Frequência das sessões">
            Combinamos a frequência na avaliação e ajustamo-la se for preciso.
          </PracticalAnswer>
          <PracticalAnswer title="Seguro">
            A Tempo não tem acordos com seguradoras. Paga a sessão e recebe uma
            fatura-recibo. Confirme com a seguradora se há reembolso.
          </PracticalAnswer>
          <PracticalAnswer title="Como chegar">
            {practice.gettingThere}
          </PracticalAnswer>
          <p>
            <Link to={pricesContactPage.path} className="inline-block py-3">
              Ver preços e formas de pagamento
            </Link>
          </p>
        </div>
      </div>
    </Section>
  )
}

function MainAnswer({ title, children }) {
  return (
    <div>
      <h3 className="mb-3 font-display text-heading-1">{title}</h3>
      <p className="max-w-reading">{children}</p>
    </div>
  )
}

function PracticalAnswer({ title, children }) {
  return (
    <div>
      <h3 className="mb-1 font-bold">{title}</h3>
      <p className="max-w-reading">{children}</p>
    </div>
  )
}
