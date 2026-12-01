import { describe, it, expect } from 'vitest'
import { calculateDistanceSegments } from '@/lib/distance'

describe('lib/distance', () => {
  it('measures horizontal and vertical gaps between disjoint sibling elements', () => {
    const selected = { top: 100, left: 100, width: 100, height: 50, right: 200, bottom: 150 }
    const hovered = { top: 174, left: 240, width: 80, height: 40, right: 320, bottom: 214 }

    const segments = calculateDistanceSegments(selected, hovered)
    const h = segments.find((s) => s.orientation === 'h')
    const v = segments.find((s) => s.orientation === 'v')

    expect(h?.value).toBe(40)
    expect(v?.value).toBe(24)
  })

  it('measures 4-sided inner distances when one element is contained inside another', () => {
    const parent = { top: 50, left: 40, width: 300, height: 200, right: 340, bottom: 250 }
    const child = { top: 70, left: 64, width: 200, height: 120, right: 264, bottom: 190 }

    const segments = calculateDistanceSegments(parent, child)
    const values = segments.map((s) => s.value).sort((a, b) => a - b)

    // top=20, left=24, bottom=60, right=76
    expect(values).toEqual([20, 24, 60, 76])
  })
})
