import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'
import { createServiceSaveAction, serviceSavePath } from '@/lib/serviceAction'
import { createServicesLoader } from '@/lib/servicesLoader'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'

const assessment = {
  id: 'assessment',
  name: 'Avaliação inicial',
  description: 'Conversa, observação e plano.',
  duration_minutes: 60,
  session_count: 1,
  price_cents: 4500,
  bookable_online: true,
  active: true,
}
const session = {
  ...assessment,
  id: 'session',
  name: 'Sessão de fisioterapia',
  description: 'Tratamento e exercício.',
  duration_minutes: 45,
  price_cents: 3500,
}
const pack = {
  ...session,
  id: 'pack',
  name: 'Pack de 10 sessões',
  description: '',
  session_count: 10,
  price_cents: 32000,
  bookable_online: false,
}

const values = (priceCents, durationMinutes, isActive = true) => ({
  priceCents,
  durationMinutes,
  isActive,
})

beforeAll(async () => {
  await Promise.all([
    import('@/pages/backoffice/BackofficeLayout'),
    import('@/pages/backoffice/BackofficeAccessError'),
    import('@/pages/backoffice/ServicesPage'),
  ])
}, 30000)

function openPage({
  services = [assessment, session, pack],
  fetchEveryService = vi.fn(async () => services),
  saveService = vi.fn(async () => ({ outcome: 'saved' })),
} = {}) {
  const router = createMemoryRouter(
    [
      createBackofficeRoutes(
        async () => ({
          status: 'staff',
          staff: { id: '1', fullName: 'Joana', role: 'admin' },
        }),
        () => null,
        () => null,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        createServicesLoader(fetchEveryService),
      ),
      { path: serviceSavePath, action: createServiceSaveAction(saveService) },
    ],
    { dataStrategy: loadNeededRoutes, initialEntries: ['/gestao/servicos'] },
  )
  render(<RouterProvider router={router} />)

  return { saveService, fetchEveryService }
}

async function findService(name) {
  const item = await screen.findByRole('listitem', { name })

  return {
    item: within(item),
    price: within(item).getByRole('textbox', { name: 'Preço (€)' }),
    duration: within(item).getByRole('combobox', { name: /^Duração/ }),
    active: within(item).getByRole('checkbox', { name: 'Ativo' }),
    save: within(item).getByRole('button', { name: 'Guardar' }),
  }
}

async function typePrice(price, text) {
  await userEvent.clear(price)
  if (text) await userEvent.type(price, text)
}

describe('the services page', () => {
  it('shows an empty state when no services have been registered', async () => {
    openPage({ services: [] })

    expect(await screen.findByText('Não há serviços registados.')).toBeVisible()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('lists every service with its texts locked, in the order given', async () => {
    openPage({ services: [assessment, session, { ...pack, active: false }] })

    const off = await findService('Pack de 10 sessões')

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual([
      'Avaliação inicial',
      'Sessão de fisioterapia',
      'Pack de 10 sessões',
    ])
    expect(
      screen.getByText(
        'Nesta demonstração, os nomes e as descrições não podem ser alterados.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Conversa, observação e plano.'),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('textbox')).toHaveLength(3)
    expect(off.active).not.toBeChecked()
    expect(off.price).toHaveValue('320')
    expect(
      off.item.getByText('Desativado: não aparece no site nem nas marcações.'),
    ).toBeInTheDocument()
  })

  it('saves a price typed with a comma and a new duration', async () => {
    const { saveService } = openPage()
    const { item, price, duration, save } = await findService(
      'Sessão de fisioterapia',
    )

    await typePrice(price, '37,50')
    await userEvent.selectOptions(duration, '60')
    await userEvent.click(save)

    expect(await item.findByText('Alterações guardadas.')).toBeInTheDocument()
    expect(saveService).toHaveBeenCalledWith({
      serviceId: 'session',
      knownValues: values(3500, 45),
      newValues: values(3750, 60),
    })
  })

  it.each([
    ['', 'Escreva o preço.'],
    ['abc', 'Escreva o preço em euros, como 45 ou 45,50.'],
    ['1001', 'O preço tem de estar entre 1 € e 1000 €.'],
  ])('refuses the price "%s" next to its field', async (text, message) => {
    const { saveService } = openPage()
    const { price, save } = await findService('Avaliação inicial')

    await typePrice(price, text)
    await userEvent.click(save)

    expect(price).toHaveAccessibleDescription(message)
    expect(price).toHaveFocus()
    expect(saveService).not.toHaveBeenCalled()
  })

  it('warns while a service is being turned off', async () => {
    openPage()
    const { item, active } = await findService('Avaliação inicial')

    await userEvent.click(active)

    expect(
      item.getByText(/na marcação online e na receção\. As consultas/),
    ).toBeInTheDocument()
  })

  it('does not let the last service booked online be turned off', async () => {
    openPage({ services: [{ ...assessment, active: false }, session, pack] })
    const last = await findService('Sessão de fisioterapia')
    const other = await findService('Pack de 10 sessões')

    expect(last.active).toBeDisabled()
    expect(last.active).toHaveAccessibleDescription(
      'É o único serviço que se pode marcar online, por isso não pode ser desativado.',
    )
    expect(other.active).toBeEnabled()
  })

  it('keeps the changes in the other services when one is saved', async () => {
    openPage()
    const changed = await findService('Avaliação inicial')
    const saved = await findService('Sessão de fisioterapia')

    await typePrice(changed.price, '50')
    await userEvent.click(saved.save)

    await saved.item.findByText('Alterações guardadas.')
    expect(changed.price).toHaveValue('50')
  })

  it('shows the current values after someone else changed the service', async () => {
    let current = [assessment, session, pack]
    const saveService = vi.fn(async () => {
      current = [{ ...assessment, price_cents: 6000 }, session, pack]
      return { outcome: 'service_changed' }
    })
    openPage({ fetchEveryService: async () => current, saveService })
    const changed = await findService('Avaliação inicial')
    const other = await findService('Sessão de fisioterapia')
    await typePrice(other.price, '38')

    await typePrice(changed.price, '50')
    await userEvent.click(changed.save)

    await waitFor(() =>
      expect(changed.item.getByRole('alert')).toHaveTextContent(
        'Este serviço foi alterado entretanto por outra pessoa e nada foi guardado.',
      ),
    )
    expect(changed.price).toHaveValue('50')

    await userEvent.click(
      changed.item.getByRole('button', { name: 'Ver os valores atuais' }),
    )

    await waitFor(() => expect(changed.price).toHaveValue('60'))
    expect(changed.price).toHaveFocus()
    expect(other.price).toHaveValue('38')
  })

  it('sends the values the person was looking at when they began', async () => {
    let current = [assessment, session, pack]
    const saveService = vi.fn(async ({ serviceId }) => {
      current = [{ ...assessment, price_cents: 6000 }, session, pack]
      return {
        outcome: serviceId === 'session' ? 'saved' : 'service_changed',
      }
    })
    openPage({ fetchEveryService: async () => current, saveService })
    const changed = await findService('Avaliação inicial')
    const saved = await findService('Sessão de fisioterapia')
    await typePrice(changed.price, '50')

    await userEvent.click(saved.save)
    await saved.item.findByText('Alterações guardadas.')
    await userEvent.click(changed.save)

    await changed.item.findByRole('button', { name: 'Ver os valores atuais' })
    expect(saveService).toHaveBeenLastCalledWith({
      serviceId: 'assessment',
      knownValues: values(4500, 60),
      newValues: values(5000, 60),
    })
  })

  it('keeps what was typed when saving fails, to try again', async () => {
    const saveService = vi
      .fn()
      .mockResolvedValueOnce({ outcome: 'failed' })
      .mockResolvedValueOnce({ outcome: 'saved' })
    openPage({ saveService })
    const { item, price, save } = await findService('Avaliação inicial')

    await typePrice(price, '50')
    await userEvent.click(save)
    expect(await item.findByRole('alert')).toHaveTextContent(
      'Não foi possível guardar.',
    )
    expect(price).toHaveValue('50')

    await userEvent.click(save)

    expect(await item.findByText('Alterações guardadas.')).toBeInTheDocument()
    expect(saveService).toHaveBeenLastCalledWith({
      serviceId: 'assessment',
      knownValues: values(4500, 60),
      newValues: values(5000, 60),
    })
  })

  it('offers to try again when the services cannot be loaded', async () => {
    openPage({
      fetchEveryService: async () => {
        throw new Error('offline')
      },
    })

    expect(
      await screen.findByText('Não foi possível carregar os serviços.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Tentar de novo' }),
    ).toBeInTheDocument()
  })
})
