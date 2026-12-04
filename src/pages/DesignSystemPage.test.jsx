import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { DesignSystemPage } from '@/pages/DesignSystemPage'

const mainSectionHeadings = [
  'Cores',
  'Tipografia',
  'Espaçamento, raios e sombra',
  'Botões e ligações',
  'Campos de formulário',
  'Contentor, secções, cartões e etiquetas',
  'Janela e aviso',
]

describe('DesignSystemPage', () => {
  it('renders the page title and every main section', () => {
    render(
      <MemoryRouter>
        <DesignSystemPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'Sistema de design' }),
    ).toBeInTheDocument()
    mainSectionHeadings.forEach((heading) => {
      expect(
        screen.getByRole('heading', { level: 2, name: heading }),
      ).toBeInTheDocument()
    })
  })
})
