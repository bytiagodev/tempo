import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { DemoBar } from '@/components/DemoBar'

describe('DemoBar', () => {
  it('renders the notice that the clinic is a fictional portfolio project', () => {
    render(<DemoBar />)

    expect(
      screen.getByText('Projeto de portefólio. Clínica fictícia.'),
    ).toBeInTheDocument()
  })
})
