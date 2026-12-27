import { describe, expect, it, vi } from 'vitest'
import { readEveryRow } from '@/lib/everyRow'

function createRead(total, mostPerRead) {
  const all = Array.from({ length: total }, (unused, place) => place)

  return vi.fn(async (firstRow, lastRow) => ({
    rows: all.slice(firstRow, Math.min(lastRow + 1, firstRow + mostPerRead)),
    total,
  }))
}

describe('readEveryRow', () => {
  it('reads once when everything fits', async () => {
    const readRows = createRead(3, 1000)

    await expect(readEveryRow(readRows)).resolves.toEqual([0, 1, 2])
    expect(readRows).toHaveBeenCalledTimes(1)
  })

  it('keeps reading past the row limit of one answer', async () => {
    const readRows = createRead(2500, 1000)

    const rows = await readEveryRow(readRows)

    expect(rows).toHaveLength(2500)
    expect(rows.at(-1)).toBe(2499)
    expect(readRows).toHaveBeenCalledTimes(3)
  })

  it('misses nothing when the server answers with fewer rows than asked', async () => {
    const rows = await readEveryRow(createRead(250, 100))

    expect(new Set(rows).size).toBe(250)
  })

  it('stops when rows disappear while they are being read', async () => {
    const readRows = vi
      .fn()
      .mockResolvedValueOnce({ rows: [1], total: 2 })
      .mockResolvedValueOnce({ rows: [], total: 2 })

    await expect(readEveryRow(readRows)).resolves.toEqual([1])
  })
})
