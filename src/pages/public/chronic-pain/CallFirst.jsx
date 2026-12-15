import { Section } from '@/components/Section'
import { CallOrBook } from '@/pages/public/chronic-pain/CallOrBook'

export function CallFirst() {
  return (
    <Section background="accent" aria-labelledby="falar-antes-de-decidir">
      <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[7fr_5fr]">
        <div>
          <h2
            id="falar-antes-de-decidir"
            className="mb-5 font-display text-heading-1"
          >
            Falar antes de decidir
          </h2>
          <p className="max-w-reading text-lead">
            Ligue e pergunte o que quiser saber sobre as sessões. Se já decidiu,
            também pode marcar online.
          </p>
        </div>
        <CallOrBook />
      </div>
    </Section>
  )
}
