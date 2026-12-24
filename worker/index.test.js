import { describe, expect, it, vi } from 'vitest'
import worker from './index'

function requestFrom(path) {
  const page = new Response('<!doctype html>')
  const assets = { fetch: vi.fn(async () => page) }
  const request = new Request(`https://tempo.example${path}`)

  return {
    assets,
    page,
    request,
    answer: worker.fetch(request, { ASSETS: assets }),
  }
}

describe('requests that match no file', () => {
  it.each(['/assets/Link-old.js', '/assets/index-old.css'])(
    'says %s is missing instead of sending the page, and keeps no copy',
    async (path) => {
      const { assets, answer } = requestFrom(path)
      const response = await answer

      expect(response.status).toBe(404)
      expect(response.headers.get('Content-Type')).toMatch('text/plain')
      expect(response.headers.get('Cache-Control')).toBe('no-store')
      expect(response.headers.get('X-Robots-Tag')).toBe('noindex')
      expect(assets.fetch).not.toHaveBeenCalled()
    },
  )

  it.each(['/marcar', '/gestao/agenda?dia=2026-12-30'])(
    'sends the page for %s',
    async (path) => {
      const { assets, page, request, answer } = requestFrom(path)

      expect(await answer).toBe(page)
      expect(assets.fetch).toHaveBeenCalledExactlyOnceWith(request)
    },
  )
})
