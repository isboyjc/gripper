import { describe, it, expect, beforeEach } from 'vitest'
import {
  scanPageA11y,
  buildA11yFixPrompt,
  buildA11yReportMarkdown,
} from '@/lib/a11yAuditor'

function mockBox(el: Element, width = 120, height = 36) {
  el.getBoundingClientRect = () =>
    ({
      width,
      height,
      top: 10,
      left: 10,
      right: 10 + width,
      bottom: 10 + height,
      x: 10,
      y: 10,
      toJSON: () => {},
    }) as DOMRect
}

describe('a11yAuditor', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    document.documentElement.removeAttribute('lang')
    document.title = 'A11y Test Page'
  })

  it('detects WCAG 2.1/2.2 violations across light DOM and open Shadow DOM', () => {
    document.body.style.backgroundColor = 'rgb(255, 255, 255)'
    mockBox(document.body, 1280, 900)

    // 1. Image missing alt
    const img = document.createElement('img')
    img.src = 'https://example.com/banner.png'
    img.className = 'hero-img'
    mockBox(img, 300, 120)
    document.body.appendChild(img)

    // 2. Icon-only button without accessible name & small tap target (<24px)
    const iconBtn = document.createElement('button')
    iconBtn.className = 'tiny-icon-btn'
    mockBox(iconBtn, 18, 18)
    document.body.appendChild(iconBtn)

    // 3. Empty link
    const emptyLink = document.createElement('a')
    emptyLink.href = '/settings'
    emptyLink.className = 'empty-link'
    mockBox(emptyLink, 32, 32)
    document.body.appendChild(emptyLink)

    // 4. Unlabeled form input
    const input = document.createElement('input')
    input.type = 'email'
    input.className = 'newsletter-input'
    mockBox(input, 200, 36)
    document.body.appendChild(input)

    // 5. Heading level skip: H1 -> H4
    const h1 = document.createElement('h1')
    h1.textContent = 'Main Title'
    h1.style.color = 'rgb(17, 24, 39)'
    mockBox(h1, 400, 40)
    document.body.appendChild(h1)

    const h4 = document.createElement('h4')
    h4.textContent = 'Skipped Subheading'
    h4.style.color = 'rgb(17, 24, 39)'
    mockBox(h4, 300, 24)
    document.body.appendChild(h4)

    // 6. Low contrast text inside open Shadow DOM
    const host = document.createElement('x-notice')
    mockBox(host, 240, 40)
    const shadow = host.attachShadow({ mode: 'open' })
    const shadowText = document.createElement('p')
    shadowText.className = 'faint-text'
    shadowText.textContent = 'Hard to read text'
    shadowText.style.color = 'rgb(210, 210, 210)'
    shadowText.style.fontSize = '13px'
    mockBox(shadowText, 200, 20)
    shadow.appendChild(shadowText)
    document.body.appendChild(host)

    const report = scanPageA11y()
    const ruleIds = new Set(report.issues.map((i) => i.ruleId))

    expect(ruleIds.has('doc-meta')).toBe(true)
    expect(ruleIds.has('img-alt')).toBe(true)
    expect(ruleIds.has('button-name')).toBe(true)
    expect(ruleIds.has('link-name')).toBe(true)
    expect(ruleIds.has('input-label')).toBe(true)
    expect(ruleIds.has('heading-order')).toBe(true)
    expect(ruleIds.has('tap-target')).toBe(true)
    expect(ruleIds.has('contrast')).toBe(true)
    expect(report.counts.error).toBeGreaterThanOrEqual(5)
    expect(report.score).toBeLessThan(80)
  })

  it('builds localized EN & ZH AI fix prompts and audit markdown reports', () => {
    const sampleIssue = {
      id: 'a11y-0',
      ruleId: 'button-name' as const,
      wcag: 'WCAG 4.1.2',
      severity: 'error' as const,
      selector: 'button.icon-close',
      detail: 'button.icon-close',
      snippet: '<button class="icon-close"></button>',
    }

    const fixEn = buildA11yFixPrompt(sampleIssue, 'https://gripper.dev', 'en')
    expect(fixEn).toContain('Accessibility Fix Context (WCAG 4.1.2')
    expect(fixEn).toContain('button.icon-close')

    const fixZh = buildA11yFixPrompt(sampleIssue, 'https://gripper.dev', 'zh')
    expect(fixZh).toContain('无障碍问题修复上下文（WCAG 4.1.2')
    expect(fixZh).toContain('目标选择器')

    const report = {
      pageUrl: 'https://gripper.dev',
      pageTitle: 'Gripper',
      scannedElements: 80,
      score: 86,
      counts: { error: 1, warning: 0, info: 0 },
      issues: [sampleIssue],
      scannedAt: Date.now(),
    }

    expect(buildA11yReportMarkdown(report, 'en')).toContain('# Accessibility Audit Report')
    expect(buildA11yReportMarkdown(report, 'zh')).toContain('# 无障碍体检报告')
  })

  it('skips aria-hidden/inert subtrees, recognizes Shadow DOM <main>, and exempts inline paragraph links', () => {
    document.documentElement.setAttribute('lang', 'en')
    document.body.style.backgroundColor = 'rgb(255, 255, 255)'
    mockBox(document.body, 1280, 900)

    // <main> inside open Shadow DOM should satisfy landmark check
    const appHost = document.createElement('x-app')
    mockBox(appHost, 1280, 900)
    const appShadow = appHost.attachShadow({ mode: 'open' })
    const shadowMain = document.createElement('main')
    mockBox(shadowMain, 1200, 800)
    appShadow.appendChild(shadowMain)
    document.body.appendChild(appHost)

    // Decorative subtree hidden with aria-hidden="true" should not trigger errors
    const hiddenWrap = document.createElement('div')
    hiddenWrap.setAttribute('aria-hidden', 'true')
    mockBox(hiddenWrap, 100, 40)
    const hiddenBtn = document.createElement('button')
    mockBox(hiddenBtn, 16, 16)
    hiddenWrap.appendChild(hiddenBtn)
    document.body.appendChild(hiddenWrap)

    // Inline link inside paragraph text should not trigger WCAG 2.2 SC 2.5.8 tap-target warning
    const para = document.createElement('p')
    para.style.color = 'rgb(17, 24, 39)'
    mockBox(para, 400, 22)
    para.appendChild(document.createTextNode('Read our '))
    const inlineLink = document.createElement('a')
    inlineLink.href = '/terms'
    inlineLink.textContent = 'terms'
    inlineLink.style.display = 'inline'
    inlineLink.style.color = 'rgb(29, 78, 216)'
    mockBox(inlineLink, 38, 18)
    para.appendChild(inlineLink)
    document.body.appendChild(para)

    const report = scanPageA11y()
    expect(report.issues.some((i) => i.detail.includes('<main>'))).toBe(false)
    expect(report.issues.some((i) => i.ruleId === 'button-name')).toBe(false)
    expect(report.issues.some((i) => i.ruleId === 'tap-target')).toBe(false)
  })
})
