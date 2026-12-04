import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { Select } from '@/components/Select'
import { Textarea } from '@/components/Textarea'

describe('Field', () => {
  it('connects the label and hint to the control', () => {
    render(
      <Field label="Nome" hint="Nome e apelido">
        <Input />
      </Field>,
    )

    const control = screen.getByLabelText('Nome')
    expect(control).toHaveAccessibleDescription('Nome e apelido')
    expect(control).not.toHaveAttribute('aria-invalid')
  })

  it('marks the control invalid and describes it with the error', () => {
    render(
      <Field label="Nome" hint="Nome e apelido" error="Indique o seu nome">
        <Input />
      </Field>,
    )

    const control = screen.getByLabelText('Nome')
    expect(control).toHaveAttribute('aria-invalid', 'true')
    expect(control).toHaveAccessibleDescription(
      'Nome e apelido Indique o seu nome',
    )
  })

  it.each([
    ['Input', Input],
    ['Select', Select],
    ['Textarea', Textarea],
  ])('keeps the id and ref given to %s', (componentName, Control) => {
    const controlRef = createRef()
    render(
      <Field label="Nome">
        <Control id="patient-name" ref={controlRef} />
      </Field>,
    )

    const control = screen.getByLabelText('Nome')
    expect(control).toHaveAttribute('id', 'patient-name')
    expect(controlRef.current).toBe(control)
  })
})
