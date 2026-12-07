import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ClosingQuestions } from '@/components/ClosingQuestions'

describe('ClosingQuestions', () => {
  it('shows every answer without a tap', () => {
    render(
      <ClosingQuestions
        questions={[
          { question: 'Primeira?', answer: 'Resposta um.' },
          { question: 'Segunda?', answer: 'Resposta dois.' },
        ]}
      />,
    )

    expect(screen.getByText('Resposta um.')).toBeVisible()
    expect(screen.getByText('Resposta dois.')).toBeVisible()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
