import { describe, it, expect, beforeEach } from 'vitest'
import { buildCompactDomSnippet, buildAIContextPrompt } from '@/lib/aiContext'
import { probeFrameworkInfoSync } from '@/lib/domAnalyzer'
import '@/content/pageBridge'
import type { SelectedElementInfo } from '@/types'

const mockElementInfo: SelectedElementInfo = {
  tagName: 'button',
  id: 'cta-primary',
  className: 'btn-primary rounded-xl',
  selector: 'button#cta-primary',
  inShadowDom: true,
  frameworkInfo: {
    framework: 'react',
    componentName: 'HeroActionButton',
    componentStack: ['HeroActionButton', 'HeroSection', 'HomePage'],
    sourceFile: 'src/components/HeroActionButton.tsx',
    sourceLine: 42,
  },
  domSnippet: '<button id="cta-primary" class="btn-primary">Get Started</button>',
  dimensions: { width: 160, height: 44 },
  position: { x: 120, y: 240 },
  boxModel: {
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
    border: { top: 1, right: 1, bottom: 1, left: 1 },
    padding: { top: 10, right: 20, bottom: 10, left: 20 },
    content: { width: 118, height: 22 },
  },
  computedStyles: {
    display: 'inline-flex',
    'background-color': 'rgb(59, 130, 246)',
    color: 'rgb(255, 255, 255)',
    'border-radius': '12px',
  },
  tailwindClasses: 'inline-flex px-5 py-2.5 rounded-xl bg-blue-500 text-white',
  colors: [
    {
      hex: '#3B82F6',
      rgb: 'rgb(59, 130, 246)',
      hsl: 'hsl(217, 91%, 60%)',
      oklch: 'oklch(0.62 0.21 260)',
      tailwind: 'blue-500',
      property: 'background-color',
    },
  ],
  contrast: {
    ratio: 4.52,
    aa: true,
    aaLarge: true,
    aaa: false,
    level: 'AA',
    foreground: '#FFFFFF',
    background: '#3B82F6',
  },
  typography: [
    {
      fontFamily: 'Inter, sans-serif',
      fontSize: '14px',
      fontWeight: '600',
      lineHeight: '20px',
      letterSpacing: '0px',
      textAlign: 'center',
      color: 'rgb(255, 255, 255)',
    },
  ],
  assets: [],
  pageUrl: 'https://gripper.dev/en',
}

describe('aiContext & framework bridge', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('builds clean compact HTML snippet stripping noisy attributes and summarizing SVGs', () => {
    const card = document.createElement('div')
    card.setAttribute('class', 'pricing-card')
    card.setAttribute('style', 'color: red;')
    card.setAttribute('data-analytics-id', 'abc123')
    card.innerHTML =
      '<svg width="20" height="20"><path d="M0 0 L100 100"></path></svg><script>alert(1)</script><p>Pro Plan</p>'

    const snippet = buildCompactDomSnippet(card)
    expect(snippet).toContain('<div class="pricing-card">')
    expect(snippet).toContain('<svg>')
    expect(snippet).not.toContain('M0 0 L100 100')
    expect(snippet).not.toContain('data-analytics-id')
    expect(snippet).not.toContain('script')
    expect(snippet).toContain('<p>Pro Plan</p>')
  })

  it('generates localized AI prompts in both en and zh across replicate, fix (with Live Edit diff), and spec modes', () => {
    const replicateEn = buildAIContextPrompt(mockElementInfo, 'replicate', undefined, 'en')
    expect(replicateEn).toContain('UI Component Context for AI Implementation')
    expect(replicateEn).toContain('<HeroActionButton />')
    expect(replicateEn).toContain('src/components/HeroActionButton.tsx:42')
    expect(replicateEn).toContain('inside Shadow DOM')
    expect(replicateEn).toContain('Compact HTML Structure')
    expect(replicateEn).toContain('inline-flex px-5 py-2.5')

    const fixEn = buildAIContextPrompt(
      mockElementInfo,
      'fix',
      {
        'border-radius': '16px',
        padding: '12px 24px',
      },
      'en'
    )
    expect(fixEn).toContain('UI Element Debug / Fix Context')
    expect(fixEn).toContain('Requested Visual Adjustments (Live Edit Diff)')
    expect(fixEn).toContain('border-radius: 16px;')
    expect(fixEn).toContain('padding: 12px 24px;')

    const specEn = buildAIContextPrompt(mockElementInfo, 'spec', undefined, 'en')
    expect(specEn).toContain('UI Component Design Specification')
    expect(specEn).not.toContain('Compact HTML Structure')
    expect(specEn).toContain('4.52:1')

    // Chinese locale prompt output
    const replicateZh = buildAIContextPrompt(mockElementInfo, 'replicate', undefined, 'zh')
    expect(replicateZh).toContain('UI 组件复刻上下文（由 Gripper 提取）')
    expect(replicateZh).toContain('位于 Shadow DOM 内部')
    expect(replicateZh).toContain('### 精简 HTML 结构')
    expect(replicateZh).toContain('1:1 实现')

    const fixZh = buildAIContextPrompt(
      mockElementInfo,
      'fix',
      { 'border-radius': '16px' },
      'zh'
    )
    expect(fixZh).toContain('UI 元素排查与修复上下文（由 Gripper 提取）')
    expect(fixZh).toContain('### 期望样式改动（实时微调 Diff）')
    expect(fixZh).toContain('源码位置')

    const specZh = buildAIContextPrompt(mockElementInfo, 'spec', undefined, 'zh')
    expect(specZh).toContain('UI 组件设计规范（由 Gripper 提取）')
    expect(specZh).not.toContain('精简 HTML 结构')
  })

  it('detects React fiber & source coordinates synchronously via MAIN-world DOM bridge and cleans temporary attributes', () => {
    const el = document.createElement('button')
    document.body.appendChild(el)

    function PricingCard() {
      return null
    }

    ;(el as unknown as Record<string, unknown>).__reactFiber$test = {
      type: PricingCard,
      _debugSource: {
        fileName: 'src/sections/PricingCard.tsx',
        lineNumber: 88,
        columnNumber: 5,
      },
      return: {
        type: function PricingSection() {
          return null
        },
        return: null,
      },
    }

    const fw = probeFrameworkInfoSync(el)
    expect(fw).toBeDefined()
    expect(fw?.framework).toBe('react')
    expect(fw?.componentName).toBe('PricingCard')
    expect(fw?.componentStack).toEqual(['PricingCard', 'PricingSection'])
    expect(fw?.sourceFile).toBe('src/sections/PricingCard.tsx')
    expect(fw?.sourceLine).toBe(88)

    // Ensure zero temporary DOM attributes remain after sync probe
    expect(el.hasAttribute('data-gripper-probe')).toBe(false)
    expect(document.documentElement.hasAttribute('data-gripper-fw-result')).toBe(false)
  })
})
