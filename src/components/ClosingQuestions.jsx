import { useId } from 'react'
import { Section } from '@/components/Section'

export function ClosingQuestions({ heading = 'Antes de marcar', questions }) {
  const headingId = useId()

  return (
    <Section className="pt-0 md:pt-0" aria-labelledby={headingId}>
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[5fr_7fr]">
        <h2 id={headingId} className="font-display text-heading-2">
          {heading}
        </h2>
        <div className="flex max-w-reading flex-col gap-8">
          {questions.map(({ question, answer }) => (
            <div key={question}>
              <h3 className="mb-2 font-display text-heading-3">{question}</h3>
              <p>{answer}</p>
            </div>
          ))}
        </div>
      </div>
    </Section>
  )
}
