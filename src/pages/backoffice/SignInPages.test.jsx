import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, redirect } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { DemoSignInPage } from '@/pages/backoffice/DemoSignInPage'
import { SignInPage } from '@/pages/backoffice/SignInPage'

const wrongDetails = 'Email ou palavra-passe incorretos.'
const otherFailure = 'Não foi possível entrar. Tente de novo.'
const demoText =
  'Demonstração com dados fictícios. Escolha um perfil para entrar. Os dados são repostos todas as noites.'

function renderPage({ Component, path, action }) {
  const router = createMemoryRouter(
    [
      { path, Component, action },
      { path: '/gestao', Component: () => <p>Painel</p> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
}

function renderSignIn(action) {
  renderPage({ Component: SignInPage, path: '/gestao/entrar', action })
}

function renderDemo(action) {
  renderPage({ Component: DemoSignInPage, path: '/demo', action })
}

async function fillAndSubmit(user, { email, password }) {
  await user.type(screen.getByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Palavra-passe'), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

async function expectAnnounced(message) {
  await waitFor(() =>
    expect(screen.getByRole('alert')).toHaveTextContent(message),
  )
}

async function readFields(request) {
  return Object.fromEntries(await request.formData())
}

describe('/gestao/entrar', () => {
  it('shows the title, both fields and the button, with sign-in autocomplete values', () => {
    renderSignIn(() => null)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Entrar na gestão' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute(
      'autocomplete',
      'username',
    )
    expect(screen.getByLabelText('Palavra-passe')).toHaveAttribute(
      'autocomplete',
      'current-password',
    )
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('says nothing about a demo and has no forgotten password link', () => {
    renderSignIn(() => null)

    expect(document.body).not.toHaveTextContent(/demo/i)
    expect(document.body).not.toHaveTextContent(/fictíci/i)
    expect(screen.queryByRole('button', { name: /como/ })).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('sends the typed details and goes to the backoffice on success', async () => {
    const received = []
    renderSignIn(async ({ request }) => {
      received.push(await readFields(request))
      return redirect('/gestao')
    })
    const user = userEvent.setup()

    await fillAndSubmit(user, { email: 'ana@example.com', password: 'segredo' })

    expect(await screen.findByText('Painel')).toBeInTheDocument()
    expect(received).toEqual([
      { email: 'ana@example.com', password: 'segredo' },
    ])
  })

  it('sends the address asked for from the query string with the details', async () => {
    const received = []
    const router = createMemoryRouter(
      [
        {
          path: '/gestao/entrar',
          Component: SignInPage,
          action: async ({ request }) => {
            received.push(await readFields(request))
            return null
          },
        },
      ],
      { initialEntries: ['/gestao/entrar?volta=%2Fgestao%2Fagenda%3Fdia%3D1'] },
    )
    render(<RouterProvider router={router} />)
    const user = userEvent.setup()

    await fillAndSubmit(user, { email: 'ana@example.com', password: 'segredo' })

    await waitFor(() =>
      expect(received).toEqual([
        {
          email: 'ana@example.com',
          password: 'segredo',
          volta: '/gestao/agenda?dia=1',
        },
      ]),
    )
  })

  it('shows the wrong details message and keeps the email', async () => {
    renderSignIn(() => ({ outcome: 'wrong_details' }))
    const user = userEvent.setup()

    await fillAndSubmit(user, { email: 'ana@example.com', password: 'errada' })

    await expectAnnounced(wrongDetails)
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com')
  })

  it('shows the generic message for any other failure', async () => {
    renderSignIn(() => ({ outcome: 'failed' }))
    const user = userEvent.setup()

    await fillAndSubmit(user, { email: 'ana@example.com', password: 'segredo' })

    await expectAnnounced(otherFailure)
  })

  it('does not send empty fields and points at the first one', async () => {
    const action = vi.fn()
    renderSignIn(action)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Escreva o seu email.')).toBeVisible()
    expect(screen.getByText('Escreva a palavra-passe.')).toBeVisible()
    expect(screen.getByLabelText('Email')).toHaveFocus()
    expect(action).not.toHaveBeenCalled()
  })

  it('sends once while waiting, even if the form is submitted again', async () => {
    let finish
    const action = vi.fn(
      () => new Promise((resolve) => (finish = () => resolve(null))),
    )
    renderSignIn(action)
    const user = userEvent.setup()

    await fillAndSubmit(user, { email: 'ana@example.com', password: 'segredo' })
    await screen.findByRole('button', { name: 'A entrar' })
    await user.type(screen.getByLabelText('Palavra-passe'), '{Enter}')
    await user.click(screen.getByRole('button', { name: 'A entrar' }))
    finish()

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Entrar' }),
      ).toBeInTheDocument(),
    )
    expect(action).toHaveBeenCalledTimes(1)
  })
})

describe('/demo', () => {
  it('shows the demo text and both profile buttons before the form', () => {
    renderDemo(() => null)

    expect(screen.getByText(demoText)).toBeInTheDocument()
    const joana = screen.getByRole('button', { name: 'Entrar como Joana' })
    const reception = screen.getByRole('button', {
      name: 'Entrar como receção',
    })
    const emailField = screen.getByLabelText('Email')
    expect(
      joana.compareDocumentPosition(emailField) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(reception).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })

  it.each([
    ['Entrar como Joana', 'admin'],
    ['Entrar como receção', 'reception'],
  ])('%s sends the profile only', async (label, profile) => {
    const received = []
    renderDemo(async ({ request }) => {
      received.push(await readFields(request))
      return null
    })
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: label }))

    await waitFor(() => expect(received).toEqual([{ profile }]))
  })

  it('shows a failure from a profile button', async () => {
    renderDemo(() => ({ outcome: 'failed' }))
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Entrar como Joana' }))

    await expectAnnounced(otherFailure)
  })

  it('ignores a second click while the first is waiting', async () => {
    let finish
    const action = vi.fn(
      () => new Promise((resolve) => (finish = () => resolve(null))),
    )
    renderDemo(action)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Entrar como Joana' }))
    await user.click(
      screen.getByRole('button', { name: 'Entrar como receção' }),
    )
    finish()

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1))
  })
})
