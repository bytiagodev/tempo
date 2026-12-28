import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fetchActiveServices,
  fetchBookableServices,
  fetchDeskServices,
  fetchEveryService,
} from '@/lib/servicesData'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/supabase', () => ({ supabase: { from: vi.fn() } }))

function mockQuery(result) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    order: vi.fn(() => Promise.resolve(result)),
  }
  supabase.from.mockReturnValue(query)
  return query
}

describe('fetchActiveServices', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('asks for active services only, in display order', async () => {
    const services = [{ id: 'a' }]
    const query = mockQuery({ data: services, error: null })

    await expect(fetchActiveServices()).resolves.toBe(services)
    expect(supabase.from).toHaveBeenCalledWith('services')
    expect(query.eq).toHaveBeenCalledWith('active', true)
    expect(query.order).toHaveBeenCalledWith('sort_order')
  })

  it('selects only the columns the price list shows', async () => {
    const query = mockQuery({ data: [], error: null })

    await fetchActiveServices()

    expect(query.select).toHaveBeenCalledWith(
      'id, name, description, duration_minutes, session_count, price_cents',
    )
  })

  it('throws the Supabase error', async () => {
    const error = new Error('relation does not exist')
    mockQuery({ data: null, error })

    await expect(fetchActiveServices()).rejects.toBe(error)
  })
})

describe('fetchEveryService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('asks for every service, off ones too, in display order', async () => {
    const services = [{ id: 'a' }]
    const query = mockQuery({ data: services, error: null })

    await expect(fetchEveryService()).resolves.toBe(services)
    expect(query.eq).not.toHaveBeenCalled()
    expect(query.order).toHaveBeenCalledWith('sort_order')
  })

  it('throws the Supabase error', async () => {
    const error = new Error('relation does not exist')
    mockQuery({ data: null, error })

    await expect(fetchEveryService()).rejects.toBe(error)
  })
})

describe('fetchDeskServices', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('asks for active services that are one appointment, in display order', async () => {
    const services = [{ id: 'a' }]
    const query = mockQuery({ data: services, error: null })

    await expect(fetchDeskServices()).resolves.toBe(services)
    expect(query.select).toHaveBeenCalledWith('id, name, duration_minutes')
    expect(query.eq.mock.calls).toEqual([
      ['active', true],
      ['session_count', 1],
    ])
    expect(query.order).toHaveBeenCalledWith('sort_order')
  })

  it('throws the Supabase error', async () => {
    const error = new Error('relation does not exist')
    mockQuery({ data: null, error })

    await expect(fetchDeskServices()).rejects.toBe(error)
  })
})

describe('fetchBookableServices', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('asks for active services that can be booked online, in display order', async () => {
    const services = [{ id: 'a' }]
    const query = mockQuery({ data: services, error: null })

    await expect(fetchBookableServices()).resolves.toBe(services)
    expect(supabase.from).toHaveBeenCalledWith('services')
    expect(query.select).toHaveBeenCalledWith(
      'id, name, description, duration_minutes, price_cents',
    )
    expect(query.eq).toHaveBeenCalledWith('active', true)
    expect(query.eq).toHaveBeenCalledWith('bookable_online', true)
    expect(query.order).toHaveBeenCalledWith('sort_order')
  })

  it('throws the Supabase error', async () => {
    const error = new Error('relation does not exist')
    mockQuery({ data: null, error })

    await expect(fetchBookableServices()).rejects.toBe(error)
  })
})
