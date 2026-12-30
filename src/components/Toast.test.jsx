import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Toast } from '@/components/Toast'

function DismissibleToast(toastProps) {
  const [message, setMessage] = useState('Consulta marcada.')

  return (
    <Toast
      {...toastProps}
      message={message}
      onDismiss={() => setMessage(null)}
    />
  )
}

describe('Toast', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it.each(['success', 'info'])('announces %s politely', (variant) => {
    render(<DismissibleToast variant={variant} />)

    expect(screen.getByRole('status')).toHaveTextContent('Consulta marcada.')
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
  })

  it('announces errors as alerts', () => {
    render(<DismissibleToast variant="error" />)

    expect(screen.getByRole('alert')).toHaveTextContent('Consulta marcada.')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('can be dismissed', async () => {
    render(<DismissibleToast />)

    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('hides itself after the given time', () => {
    vi.useFakeTimers()
    render(<DismissibleToast hideAfterMilliseconds={5000} />)

    act(() => vi.advanceTimersByTime(5000))

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('keeps a timed message open while its close button has focus', () => {
    vi.useFakeTimers()
    render(<button type="button">Mostrar aviso</button>)
    const trigger = screen.getByRole('button', { name: 'Mostrar aviso' })
    render(
      <DismissibleToast hideAfterMilliseconds={5000} returnFocusTo={trigger} />,
    )

    const close = screen.getByRole('button', { name: 'Fechar' })
    act(() => close.focus())
    act(() => vi.advanceTimersByTime(6000))
    expect(close).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Consulta marcada.')

    fireEvent.click(close)
    expect(trigger).toHaveFocus()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('restarts its dismissal timer when the pointer leaves', () => {
    vi.useFakeTimers()
    render(<DismissibleToast hideAfterMilliseconds={5000} />)
    const close = screen.getByRole('button', { name: 'Fechar' })

    fireEvent.mouseEnter(close)
    act(() => vi.advanceTimersByTime(6000))
    expect(close).toBeVisible()

    fireEvent.mouseLeave(close)
    act(() => vi.advanceTimersByTime(5000))
    expect(close).not.toBeInTheDocument()
  })

  it('never hides an error by itself', () => {
    vi.useFakeTimers()
    render(<DismissibleToast variant="error" hideAfterMilliseconds={5000} />)

    act(() => vi.advanceTimersByTime(60000))

    expect(screen.getByRole('alert')).toHaveTextContent('Consulta marcada.')
  })
})
