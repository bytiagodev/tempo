import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Badge } from '@/components/Badge'

describe('Badge', () => {
  it('says its status in words', () => {
    render(<Badge variant="warning">Por confirmar</Badge>)

    expect(screen.getByText('Por confirmar')).toBeInTheDocument()
  })
})
