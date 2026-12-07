import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { JoanaPage } from '@/pages/public/JoanaPage'

describe('JoanaPage', () => {
  it('never presents the model in the photograph as Joana', () => {
    render(<JoanaPage />, { wrapper: MemoryRouter })

    expect(screen.getByRole('img').getAttribute('alt')).not.toMatch(/joana/i)
  })
})
