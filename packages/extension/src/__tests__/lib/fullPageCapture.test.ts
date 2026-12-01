import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  detectPrimaryScrollTarget,
  captureFullPage,
  detectStaticBandsFromRowData,
} from '@/lib/fullPageCapture'

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

describe('fullPageCapture', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    document.documentElement.style.overflowY = ''
    document.body.style.overflowY = ''
    Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 600, configurable: true })
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true })

    // Mock Image onload in jsdom
    vi.stubGlobal(
      'Image',
      class MockImage {
        naturalWidth = 1000
        naturalHeight = 600
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        set src(_v: string) {
          setTimeout(() => this.onload?.(), 0)
        }
      }
    )

    window.scrollTo = vi.fn((arg1: unknown, arg2?: number) => {
      const top =
        typeof arg1 === 'object' && arg1 !== null && 'top' in arg1
          ? Number((arg1 as { top?: number }).top || 0)
          : Number(arg2 || 0)
      Object.defineProperty(window, 'scrollY', { value: top, writable: true, configurable: true })
    }) as unknown as typeof window.scrollTo
  })

  it('detects internal SPA scroll container when html/body are fixed to viewport height', () => {
    document.documentElement.style.overflowY = 'hidden'
    document.body.style.overflowY = 'hidden'
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      value: 600,
      configurable: true,
    })
    Object.defineProperty(document.body, 'scrollHeight', { value: 600, configurable: true })

    const main = document.createElement('main')
    main.style.overflowY = 'auto'
    Object.defineProperty(main, 'scrollHeight', { value: 2200, configurable: true })
    Object.defineProperty(main, 'clientHeight', { value: 540, configurable: true })
    main.getBoundingClientRect = () =>
      ({
        top: 60,
        left: 0,
        width: 1000,
        height: 540,
        right: 1000,
        bottom: 600,
        x: 0,
        y: 60,
        toJSON: () => {},
      }) as DOMRect
    document.body.appendChild(main)

    const target = detectPrimaryScrollTarget()
    expect(target.kind).toBe('element')
    expect(target.element).toBe(main)
    expect(target.scrollHeight).toBe(2200)
  })

  it('captures multiple slices for internal SPA scroll containers and restores scrollTop', async () => {
    document.documentElement.style.overflowY = 'hidden'
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      value: 600,
      configurable: true,
    })
    Object.defineProperty(document.body, 'scrollHeight', { value: 600, configurable: true })

    const main = document.createElement('main')
    main.style.overflowY = 'auto'
    main.scrollTop = 120
    Object.defineProperty(main, 'scrollHeight', { value: 1620, configurable: true })
    Object.defineProperty(main, 'clientHeight', { value: 540, configurable: true })
    main.getBoundingClientRect = () =>
      ({
        top: 60,
        left: 0,
        width: 1000,
        height: 540,
        right: 1000,
        bottom: 600,
        x: 0,
        y: 60,
        toJSON: () => {},
      }) as DOMRect
    document.body.appendChild(main)

    const captureViewport = vi.fn().mockResolvedValue(TINY_PNG)
    const result = await captureFullPage({
      captureViewport,
      minSliceIntervalMs: 1,
    })

    // 85% overlap stride across 1620px container (clientHeight 540 -> stride 459) yields 4 slices
    expect(result.slicesCaptured).toBe(4)
    expect(result.logicalHeight).toBe(1680)
    expect(captureViewport).toHaveBeenCalledTimes(4)
    // Restored original scrollTop
    expect(main.scrollTop).toBe(120)
  })

  it('captures multiple slices for standard window-scrolling pages, hides top navbar after slice 1 and shows bottom fixed footer only on final slice', async () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      value: 1800,
      configurable: true,
    })
    Object.defineProperty(document.body, 'scrollHeight', { value: 1800, configurable: true })

    const nav = document.createElement('header')
    nav.style.position = 'fixed'
    nav.getBoundingClientRect = () =>
      ({
        top: 0,
        left: 0,
        width: 1000,
        height: 64,
        right: 1000,
        bottom: 64,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect
    document.body.appendChild(nav)

    const footer = document.createElement('footer')
    footer.style.position = 'fixed'
    footer.getBoundingClientRect = () =>
      ({
        top: 552,
        left: 0,
        width: 1000,
        height: 48,
        right: 1000,
        bottom: 600,
        x: 0,
        y: 552,
        toJSON: () => {},
      }) as DOMRect
    document.body.appendChild(footer)

    const navVisibilities: string[] = []
    const footerVisibilities: string[] = []
    const captureViewport = vi.fn().mockImplementation(async () => {
      navVisibilities.push(nav.style.visibility)
      footerVisibilities.push(footer.style.visibility)
      return TINY_PNG
    })

    const result = await captureFullPage({
      captureViewport,
      minSliceIntervalMs: 1,
    })

    expect(result.slicesCaptured).toBe(4)
    expect(result.logicalHeight).toBe(1800)
    // Top fixed navbar: visible on slice 1 only, hidden on slices 2..4, restored afterwards
    expect(navVisibilities).toEqual(['', 'hidden', 'hidden', 'hidden'])
    expect(nav.style.visibility).toBe('')
    // Bottom fixed footer: hidden on slices 1..3, visible ONLY on final slice 4, restored afterwards
    expect(footerVisibilities).toEqual(['hidden', 'hidden', 'hidden', ''])
    expect(footer.style.visibility).toBe('')
  })

  it('detects repeated fixed bottom/top bars via pixel comparison while ignoring uniform background', () => {
    const w = 100
    const h = 300
    const frameA = new Uint8ClampedArray(w * h * 4)
    const frameB = new Uint8ClampedArray(w * h * 4)

    // Fill different scrolling page content in the middle
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4
        frameA[idx] = (y * 3 + x) % 255
        frameA[idx + 1] = 200
        frameA[idx + 2] = 210
        frameA[idx + 3] = 255

        frameB[idx] = ((y + 70) * 5 + x) % 255
        frameB[idx + 1] = 120
        frameB[idx + 2] = 150
        frameB[idx + 3] = 255
      }
    }

    // Paint an identical 32px bottom fixed footer bar with dark icon/text pixels on both frames
    for (let y = h - 32; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4
        const isText = x % 7 === 0
        const val = isText ? 30 : 250
        frameA[idx] = frameB[idx] = val
        frameA[idx + 1] = frameB[idx + 1] = val
        frameA[idx + 2] = frameB[idx + 2] = val
        frameA[idx + 3] = frameB[idx + 3] = 255
      }
    }

    const { topBand, bottomBand } = detectStaticBandsFromRowData(frameA, frameB, w, h)
    expect(topBand).toBe(0)
    expect(bottomBand).toBeGreaterThanOrEqual(30)
    expect(bottomBand).toBeLessThanOrEqual(38)
  })
})
