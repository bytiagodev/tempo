import { describe, expect, it } from 'vitest'
import { giveCurrentHistoryEntryAKey } from '@/lib/historyEntryKey'

function createHistoryStub(state) {
  return {
    state,
    replaceState(nextState) {
      this.state = nextState
    },
  }
}

describe('giveCurrentHistoryEntryAKey', () => {
  it('gives an entry opened by address a key of its own', () => {
    const stub = createHistoryStub(null)

    giveCurrentHistoryEntryAKey(stub, () => 'opened-now')

    expect(stub.state).toEqual({ key: 'opened-now' })
  })

  it('keeps the other things already stored in the entry', () => {
    const stub = createHistoryStub({ idx: 0 })

    giveCurrentHistoryEntryAKey(stub, () => 'opened-now')

    expect(stub.state).toEqual({ idx: 0, key: 'opened-now' })
  })

  it('leaves an entry that already has a key, so a reload keeps its place', () => {
    const stub = createHistoryStub({ key: 'earlier', idx: 3 })

    giveCurrentHistoryEntryAKey(stub, () => 'opened-now')

    expect(stub.state).toEqual({ key: 'earlier', idx: 3 })
  })

  it('gives two entries opened one after the other different keys', () => {
    const first = createHistoryStub(null)
    const second = createHistoryStub(null)

    giveCurrentHistoryEntryAKey(first)
    giveCurrentHistoryEntryAKey(second)

    expect(first.state.key).not.toBe(second.state.key)
  })
})
