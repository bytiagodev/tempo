import { describe, expect, it } from 'vitest'
import { bodyAreas } from '@/lib/bodyAreas'
import {
  jointAngle,
  jointPositions,
  jointSectorPath,
  jointTurn,
  sectorPath,
} from '@/lib/jointedFigure'

describe('jointed figure', () => {
  it('has a joint that moves for every body area', () => {
    expect(bodyAreas.map(({ id }) => id).sort()).toEqual(
      Object.keys(jointPositions).sort(),
    )
    for (const { id } of bodyAreas) {
      expect(jointTurn(id, id)).not.toBe(0)
      expect(jointSectorPath(id)).not.toContain('NaN')
    }
  })

  it('keeps the joints that are not part of the movement at rest', () => {
    expect(jointTurn('neck', 'knee')).toBe(0)
    expect(jointAngle('neck', 'knee')).toBe(jointAngle('shoulder', 'knee'))
  })

  it('turns a moving joint from where it rests', () => {
    for (const { id } of bodyAreas) {
      const otherArea = id === 'neck' ? 'shoulder' : 'neck'

      expect(jointAngle(id, id)).toBe(
        jointAngle(otherArea, id) + jointTurn(id, id),
      )
    }
  })
})

describe('sectorPath', () => {
  it('opens from the start angle in the direction of the turn', () => {
    expect(sectorPath({ radius: 10, startAngle: 0, turn: 90 })).toBe(
      'M0 0L10.00 0.00A10 10 0 0 1 0.00 10.00Z',
    )
    expect(sectorPath({ radius: 10, startAngle: 90, turn: -90 })).toBe(
      'M0 0L0.00 10.00A10 10 0 0 0 10.00 0.00Z',
    )
  })
})
