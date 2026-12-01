import { describe, it, expect, beforeEach } from 'vitest'
import { scanPageDesignSystem, exportDesignTokens } from '@/lib/designSystem'

function mockBox(el: Element, width = 120, height = 40) {
  el.getBoundingClientRect = () =>
    ({
      width,
      height,
      top: 0,
      left: 0,
      right: width,
      bottom: height,
      x: 0,
      y: 0,
      toJSON: () => {},
    }) as DOMRect
}

describe('designSystem scanner & exporter', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    document.title = 'Gripper Demo'
  })

  it('extracts colors, typography, radii, spacings, and flags WCAG contrast + outlier radius issues', () => {
    document.body.style.backgroundColor = 'rgb(255, 255, 255)'
    mockBox(document.body, 1280, 800)

    const brandBtn = document.createElement('button')
    brandBtn.className = 'cta-btn'
    brandBtn.textContent = 'Buy Now'
    brandBtn.style.backgroundColor = 'rgb(59, 130, 246)'
    brandBtn.style.color = 'rgb(255, 255, 255)'
    brandBtn.style.fontFamily = 'Inter, sans-serif'
    brandBtn.style.fontSize = '16px'
    brandBtn.style.fontWeight = '600'
    brandBtn.style.borderRadius = '8px'
    brandBtn.style.paddingTop = '12px'
    brandBtn.style.paddingLeft = '16px'
    brandBtn.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)'
    mockBox(brandBtn, 140, 44)
    document.body.appendChild(brandBtn)

    // Low contrast + outlier border-radius element
    const badBadge = document.createElement('span')
    badBadge.className = 'weak-badge'
    badBadge.textContent = 'Low contrast text'
    badBadge.style.backgroundColor = 'rgb(255, 255, 255)'
    badBadge.style.color = 'rgb(200, 200, 200)'
    badBadge.style.fontFamily = 'Inter, sans-serif'
    badBadge.style.fontSize = '12px'
    badBadge.style.fontWeight = '400'
    badBadge.style.borderRadius = '13px'
    mockBox(badBadge, 110, 24)
    document.body.appendChild(badBadge)

    // Open Shadow DOM element included in scan
    const shadowHost = document.createElement('x-callout')
    mockBox(shadowHost, 300, 80)
    const shadow = shadowHost.attachShadow({ mode: 'open' })
    const shadowNote = document.createElement('p')
    shadowNote.className = 'shadow-copy'
    shadowNote.textContent = 'Inside Web Component'
    shadowNote.style.color = 'rgb(17, 24, 39)'
    shadowNote.style.fontFamily = 'Inter, sans-serif'
    shadowNote.style.fontSize = '14px'
    shadowNote.style.paddingTop = '16px'
    mockBox(shadowNote, 240, 22)
    shadow.appendChild(shadowNote)
    document.body.appendChild(shadowHost)

    const report = scanPageDesignSystem()

    expect(report.scannedElements).toBeGreaterThanOrEqual(3)
    expect(report.colors.some((c) => c.hex === '#3B82F6' && c.role === 'brand')).toBe(true)
    expect(report.radii.some((r) => r.value === '8px')).toBe(true)
    expect(report.radii.some((r) => r.value === '13px')).toBe(true)
    expect(report.spacings.some((s) => s.value === '16px')).toBe(true)
    expect(report.shadows.length).toBe(1)

    // Lint catches both WCAG contrast failure and off-scale 13px radius
    expect(report.lintIssues.some((i) => i.kind === 'contrast' && i.selector === 'span.weak-badge')).toBe(true)
    expect(report.lintIssues.some((i) => i.kind === 'outlier-radius' && i.value === '13px')).toBe(true)
    expect(report.score).toBeLessThan(100)
    expect(report.score).toBeGreaterThanOrEqual(40)
  })

  it('exports valid tokens across all 4 formats (Tailwind v4, CSS Vars, W3C JSON, DESIGN.md)', () => {
    document.body.style.backgroundColor = 'rgb(255, 255, 255)'
    mockBox(document.body, 1280, 800)

    const el = document.createElement('div')
    el.textContent = 'Hello'
    el.style.backgroundColor = 'rgb(99, 102, 241)'
    el.style.color = 'rgb(255, 255, 255)'
    el.style.fontFamily = 'Plus Jakarta Sans, sans-serif'
    el.style.fontSize = '18px'
    el.style.borderRadius = '12px'
    el.style.paddingTop = '16px'
    mockBox(el, 200, 60)
    document.body.appendChild(el)

    const report = scanPageDesignSystem()

    const tw = exportDesignTokens(report, 'tailwind-v4')
    expect(tw).toContain('@theme {')
    expect(tw).toContain('--color-brand-1:')
    expect(tw).toContain('--radius-token-1: 12px;')

    const cssVars = exportDesignTokens(report, 'css-vars')
    expect(cssVars).toContain(':root {')
    expect(cssVars).toContain('--primary: #6366F1;')

    const jsonStr = exportDesignTokens(report, 'w3c-json')
    const parsed = JSON.parse(jsonStr) as {
      $metadata: { generator: string }
      color: { brand: Record<string, { $value: string }> }
    }
    expect(parsed.$metadata.generator).toBe('Gripper')
    expect(parsed.color.brand['brand-1'].$value).toBe('#6366F1')

    const md = exportDesignTokens(report, 'ai-markdown', 'en')
    expect(md).toContain('# Design System Specification')
    expect(md).toContain('## Color Palette')
    expect(md).toContain('#6366F1')

    const mdZh = exportDesignTokens(report, 'ai-markdown', 'zh')
    expect(mdZh).toContain('# 全站设计规范')
    expect(mdZh).toContain('## 色彩体系')
    expect(mdZh).toContain('#6366F1')
  })
})
