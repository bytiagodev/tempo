import { describe, expect, it, vi } from 'vitest'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'

function match(id, shouldLoad) {
  return {
    route: { id },
    shouldLoad,
    resolve: vi.fn(async () => ({ type: 'data', result: id })),
  }
}

function load(matches) {
  const runClientMiddleware = vi.fn((handler) => handler({ matches }))

  return {
    runClientMiddleware,
    loading: loadNeededRoutes({ matches, runClientMiddleware }),
  }
}

describe('loadNeededRoutes', () => {
  it('runs the middleware and loads only the routes that need it', async () => {
    const layout = match('layout', true)
    const page = match('page', false)
    const { loading, runClientMiddleware } = load([layout, page])

    expect(await loading).toEqual({
      layout: { type: 'data', result: 'layout' },
    })
    expect(runClientMiddleware).toHaveBeenCalledOnce()
    expect(page.resolve).not.toHaveBeenCalled()
  })

  it('runs nothing when no route needs loading', async () => {
    const { loading, runClientMiddleware } = load([match('layout', false)])

    expect(await loading).toEqual({})
    expect(runClientMiddleware).not.toHaveBeenCalled()
  })
})
