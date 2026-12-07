import { Section } from '@/components/Section'
import { panelHeadingClasses } from '@/lib/headingClasses'

export function ClosingQuestions({ heading = 'Antes de marcar', questions }) {
  return (
    <Section heading={heading}>
      <div className="flex max-w-reading flex-col gap-8">
        {questions.map(({ question, answer }) => (
          <div key={question}>
            <h3 className={`mb-2 ${panelHeadingClasses.public}`}>{question}</h3>
            <p>{answer}</p>
          </div>
        ))}
      </div>
    </Section>
  )
}
