import { describe, it, expect } from 'vitest'
import { parseColor, getContrastRatio, formatColorValue } from '@/lib/color'

describe('lib/color', () => {
  it('parses hex, rgb, rgba, and modern space-separated CSS Color 4 syntax', () => {
    const blue = parseColor('#3b82f6')
    expect(blue).not.toBeNull()
    expect(blue?.hex).toBe('#3B82F6')
    expect(blue?.tailwind).toBe('blue-500')
    expect(blue?.oklch).toMatch(/^oklch\(/)

    const semi = parseColor('rgba(59, 130, 246, 0.5)')
    expect(semi).not.toBeNull()
    expect(semi?.alpha).toBeCloseTo(0.5, 2)
    expect(semi?.hex).toBe('#3B82F680')
    expect(semi?.tailwind).toBe('blue-500/50')
    expect(semi?.oklch).toContain('/ 50%')

    const modern = parseColor('rgb(255 0 0 / 50%)')
    expect(modern).not.toBeNull()
    expect(modern?.alpha).toBeCloseTo(0.5, 2)
    expect(modern?.r).toBe(255)
  })

  it('ignores transparent values', () => {
    expect(parseColor('transparent')).toBeNull()
    expect(parseColor('rgba(0, 0, 0, 0)')).toBeNull()
  })

  it('computes accurate WCAG 2.1 contrast ratios and levels', () => {
    const blackOnWhite = getContrastRatio('#000000', '#FFFFFF')
    expect(blackOnWhite?.ratio).toBe(21)
    expect(blackOnWhite?.level).toBe('AAA')
    expect(blackOnWhite?.aa).toBe(true)
    expect(blackOnWhite?.aaa).toBe(true)

    const lowContrast = getContrastRatio('#9CA3AF', '#FFFFFF')
    expect(lowContrast?.level).toBe('Fail')
    expect(lowContrast?.aa).toBe(false)

    const blueOnWhite = getContrastRatio('#2563EB', '#FFFFFF')
    expect(blueOnWhite?.aa).toBe(true)
  })

  it('formats colors across all 5 supported formats', () => {
    const parsed = parseColor('#3B82F6')!
    expect(formatColorValue(parsed, 'HEX/HEXA')).toBe('#3B82F6')
    expect(formatColorValue(parsed, 'RGB/RGBA')).toBe('rgb(59, 130, 246)')
    expect(formatColorValue(parsed, 'HSL/HSLA')).toMatch(/^hsl\(/)
    expect(formatColorValue(parsed, 'OKLCH')).toMatch(/^oklch\(/)
    expect(formatColorValue(parsed, 'Tailwind')).toBe('blue-500')
  })
})
