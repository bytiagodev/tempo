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
            Basta que a sua mãe ou o seu pai queira.
          </MainAnswer>
          <MainAnswer title="É sempre a Joana">
            A mesma fisioterapeuta do início ao fim. Não é preciso contar a
            história outra vez.
          </MainAnswer>
        </div>
        <div className="flex flex-col gap-8">
          <PracticalAnswer title="Quantas vezes por semana">
            Combina-se depois da avaliação, de acordo com os dias e as horas que
            dão jeito, e pode mudar com o tempo.
          </PracticalAnswer>
          <PracticalAnswer title="Seguro">
            A Tempo não tem acordos com seguradoras. Paga-se a sessão e
            recebe-se uma fatura-recibo. Pergunte à seguradora se há reembolso e
            o que é preciso entregar, de preferência antes da primeira sessão.
          </PracticalAnswer>
          <PracticalAnswer title="Como chegar">
            {practice.gettingThere}
          </PracticalAnswer>
          <p>
            <Link to={pricesContactPage.path} className="inline-block py-2.5">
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
