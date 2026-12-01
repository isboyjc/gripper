import type { Locale } from '@/i18n'
import type { A11yIssue, A11yReport } from '@/types'
import { getContrastRatio, parseColor } from './color'
import { getLogicalParent, queryAllDeep } from './shadowDom'

const IGNORE_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'META',
  'LINK',
  'HEAD',
  'TITLE',
  'BR',
  'HR',
  'PATH',
])

function safeCssEscape(val: string): string {
  try {
    if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
      return CSS.escape(val)
    }
  } catch {
    // ignore
  }
  return val.replace(/[^a-zA-Z0-9_-]/g, '\\$&')
}

function buildSelector(el: Element): string {
  if (el.id) return `#${safeCssEscape(el.id)}`
  const tag = el.tagName.toLowerCase()
  const classes = Array.from(el.classList)
    .slice(0, 2)
    .map((c) => safeCssEscape(c))
  return classes.length > 0 ? `${tag}.${classes.join('.')}` : tag
}

function getEffectiveBackground(el: Element): string {
  let curr: Element | null = el
  let guard = 0
  while (curr && guard < 18) {
    const bg = window.getComputedStyle(curr).backgroundColor
    const parsed = parseColor(bg)
    if (parsed && parsed.alpha > 0.15) return bg
    curr = getLogicalParent(curr)
    guard++
  }
  return '#FFFFFF'
}

function isHiddenFromA11y(el: Element, style: CSSStyleDeclaration): boolean {
  if (el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('inert')) return true
  if (style.display === 'none' || style.visibility === 'hidden') return true
  if (parseFloat(style.opacity) < 0.05) return true
  // 检查祖先是否被 aria-hidden 或 inert 隐藏（跨 Shadow DOM）
  let parent = getLogicalParent(el)
  let guard = 0
  while (parent && guard < 12) {
    if (parent.getAttribute('aria-hidden') === 'true' || parent.hasAttribute('inert')) {
      return true
    }
    parent = getLogicalParent(parent)
    guard++
  }
  return false
}

function isInlineTextLink(el: Element, style: CSSStyleDeclaration): boolean {
  if (el.tagName.toUpperCase() !== 'A' || style.display !== 'inline') return false
  const parent = el.parentElement
  if (!parent) return false
  return Array.from(parent.childNodes).some(
    (n) => n.nodeType === Node.TEXT_NODE && (n.textContent || '').trim().length > 0
  )
}

function getAccessibleName(el: Element): string {
  const ariaLabel = el.getAttribute('aria-label')?.trim()
  if (ariaLabel) return ariaLabel

  const labelledBy = el.getAttribute('aria-labelledby')?.trim()
  if (labelledBy) {
    const root = el.getRootNode() as Document | ShadowRoot
    const parts = labelledBy
      .split(/\s+/)
      .map((id) => root.getElementById?.(id)?.textContent?.trim() || '')
      .filter(Boolean)
    if (parts.length > 0) return parts.join(' ')
  }

  const title = el.getAttribute('title')?.trim()
  if (title) return title

  const text = (el.textContent || '').replace(/\s+/g, ' ').trim()
  if (text) return text

  // 检查内部 img[alt] 或 svg[aria-label] / svg > title
  const innerImg = el.querySelector('img[alt]')
  if (innerImg) {
    const alt = innerImg.getAttribute('alt')?.trim()
    if (alt) return alt
  }
  const innerSvgTitle = el.querySelector('svg title')
  if (innerSvgTitle?.textContent?.trim()) return innerSvgTitle.textContent.trim()

  return ''
}

function hasFormLabel(el: Element): boolean {
  if (el.getAttribute('aria-label')?.trim() || el.getAttribute('aria-labelledby')?.trim()) {
    return true
  }
  if (el.getAttribute('title')?.trim()) return true
  if (el.closest('label')) return true

  const id = el.getAttribute('id')
  if (id) {
    const root = el.getRootNode() as Document | ShadowRoot
    try {
      if (root.querySelector(`label[for="${safeCssEscape(id)}"]`)) return true
    } catch {
      // ignore
    }
  }
  return false
}

function shortSnippet(el: Element): string {
  const tag = el.tagName.toLowerCase()
  const attrs: string[] = []
  for (const name of ['id', 'class', 'role', 'type', 'aria-label', 'href']) {
    const val = el.getAttribute(name)
    if (val) attrs.push(`${name}="${val.slice(0, 32)}"`)
  }
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28)
  const open = attrs.length > 0 ? `<${tag} ${attrs.join(' ')}>` : `<${tag}>`
  return text ? `${open}${text}</${tag}>` : open
}

/**
 * 轻量高速 WCAG 2.1 / 2.2 无障碍体检引擎（自动穿透开放 Shadow DOM）
 */
export function scanPageA11y(maxNodes = 900): A11yReport {
  const nodes = queryAllDeep(document, maxNodes)
  const issues: A11yIssue[] = []
  const seenKeys = new Set<string>()
  let scannedElements = 0

  const pushIssue = (issue: Omit<A11yIssue, 'id'>, dedupeKey?: string) => {
    if (issues.length >= 45) return
    const key = dedupeKey || `${issue.ruleId}-${issue.selector || issue.detail}`
    if (seenKeys.has(key)) return
    seenKeys.add(key)
    issues.push({ ...issue, id: `a11y-${issues.length}` })
  }

  // 1. 文档级检查：html[lang] 与 <main> 地标
  const docLang = document.documentElement.getAttribute('lang')?.trim()
  if (!docLang) {
    pushIssue(
      {
        ruleId: 'doc-meta',
        wcag: 'WCAG 3.1.1',
        severity: 'error',
        detail: 'Missing <html lang="...">',
      },
      'doc-lang'
    )
  }

  const hasMainLandmark =
    Boolean(document.querySelector('main, [role="main"]')) ||
    nodes.some((el) => el.tagName.toUpperCase() === 'MAIN' || el.getAttribute('role') === 'main')

  if (!hasMainLandmark) {
    pushIssue(
      {
        ruleId: 'doc-meta',
        wcag: 'WCAG 1.3.1',
        severity: 'info',
        detail: 'Missing <main> landmark',
      },
      'doc-main'
    )
  }

  let lastHeadingLevel = 0
  let h1Count = 0

  for (const el of nodes) {
    const tag = el.tagName.toUpperCase()
    if (IGNORE_TAGS.has(tag)) continue

    const rect = el.getBoundingClientRect()
    const style = window.getComputedStyle(el)
    if (isHiddenFromA11y(el, style)) continue
    if (rect.width < 1 && rect.height < 1 && tag !== 'INPUT') continue

    scannedElements++
    const selector = buildSelector(el)

    // 2. 正值 tabindex 反模式
    const tabIndexAttr = el.getAttribute('tabindex')
    if (tabIndexAttr && parseInt(tabIndexAttr, 10) > 0) {
      pushIssue({
        ruleId: 'doc-meta',
        wcag: 'WCAG 2.4.3',
        severity: 'warning',
        selector,
        detail: `tabindex="${tabIndexAttr}"`,
        snippet: shortSnippet(el),
      })
    }

    // 3. 图片缺失 alt 属性
    if (tag === 'IMG') {
      const role = el.getAttribute('role')
      const isDecorative = role === 'presentation' || role === 'none'
      if (!isDecorative && !el.hasAttribute('alt')) {
        pushIssue({
          ruleId: 'img-alt',
          wcag: 'WCAG 1.1.1',
          severity: 'error',
          selector,
          detail: (el as HTMLImageElement).src?.split('/').pop()?.slice(0, 40) || '<img>',
          snippet: shortSnippet(el),
        })
      }
    }

    // 4. 按钮缺失可访问名称（常见于纯图标按钮）
    const role = el.getAttribute('role')
    const isButton = tag === 'BUTTON' || role === 'button'
    if (isButton) {
      if (!getAccessibleName(el)) {
        pushIssue({
          ruleId: 'button-name',
          wcag: 'WCAG 4.1.2',
          severity: 'error',
          selector,
          detail: selector,
          snippet: shortSnippet(el),
        })
      }
    }

    // 5. 链接缺失可访问名称
    const isLink = (tag === 'A' && el.hasAttribute('href')) || role === 'link'
    if (isLink) {
      if (!getAccessibleName(el)) {
        pushIssue({
          ruleId: 'link-name',
          wcag: 'WCAG 2.4.4',
          severity: 'error',
          selector,
          detail: el.getAttribute('href')?.slice(0, 40) || selector,
          snippet: shortSnippet(el),
        })
      }
    }

    // 6. 表单控件缺失关联 Label
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      const inputType = (el.getAttribute('type') || 'text').toLowerCase()
      if (!['hidden', 'submit', 'button', 'reset', 'image'].includes(inputType)) {
        if (!hasFormLabel(el)) {
          pushIssue({
            ruleId: 'input-label',
            wcag: 'WCAG 1.3.1',
            severity: 'error',
            selector,
            detail: `${tag.toLowerCase()}[type="${inputType}"]`,
            snippet: shortSnippet(el),
          })
        }
      }
    }

    // 7. 标题层级跳级检查（H1 -> H4）
    if (/^H[1-6]$/.test(tag)) {
      const level = parseInt(tag[1], 10)
      if (level === 1) h1Count++
      if (lastHeadingLevel > 0 && level > lastHeadingLevel + 1) {
        pushIssue({
          ruleId: 'heading-order',
          wcag: 'WCAG 1.3.1',
          severity: 'warning',
          selector,
          detail: `H${lastHeadingLevel} → H${level}`,
          snippet: shortSnippet(el),
        })
      }
      lastHeadingLevel = level
    }

    // 8. 交互热区过小检查（WCAG 2.2 SC 2.5.8 最小 24×24px，按标准豁免段落行内文本链接）
    if ((isButton || isLink) && rect.width > 0 && rect.height > 0 && !isInlineTextLink(el, style)) {
      if (rect.width < 24 || rect.height < 24) {
        pushIssue({
          ruleId: 'tap-target',
          wcag: 'WCAG 2.5.8',
          severity: 'warning',
          selector,
          detail: `${Math.round(rect.width)}×${Math.round(rect.height)}px (< 24px)`,
          snippet: shortSnippet(el),
        })
      }
    }

    // 9. 可见直接文本 WCAG AA 对比度检查
    const hasDirectText = Array.from(el.childNodes).some(
      (n) => n.nodeType === Node.TEXT_NODE && (n.textContent || '').trim().length > 0
    )
    if (hasDirectText && rect.width >= 4 && rect.height >= 4) {
      const bg = getEffectiveBackground(el)
      const contrast = getContrastRatio(style.color, bg)
      const fontSize = parseFloat(style.fontSize) || 14
      const fontWeight = parseInt(style.fontWeight, 10) || 400
      const isLargeText = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700)
      const passed = contrast ? (isLargeText ? contrast.aaLarge : contrast.aa) : true

      if (contrast && !passed) {
        pushIssue({
          ruleId: 'contrast',
          wcag: 'WCAG 1.4.3',
          severity: 'error',
          selector,
          detail: `${contrast.ratio}:1 (${contrast.foreground} on ${contrast.background})`,
          snippet: shortSnippet(el),
        })
      }
    }
  }

  if (h1Count > 1) {
    pushIssue(
      {
        ruleId: 'heading-order',
        wcag: 'WCAG 1.3.1',
        severity: 'info',
        detail: `${h1Count} × <h1>`,
      },
      'multi-h1'
    )
  }

  const counts = { error: 0, warning: 0, info: 0 }
  for (const item of issues) {
    counts[item.severity]++
  }

  const penalty = counts.error * 7 + counts.warning * 3 + counts.info * 1
  const score = Math.max(30, Math.min(100, 100 - penalty))

  return {
    pageUrl: window.location.href,
    pageTitle: document.title,
    scannedElements,
    score,
    counts,
    issues,
    scannedAt: Date.now(),
  }
}

/**
 * 为单条无障碍问题生成中英文 AI 修复 Prompt
 */
export function buildA11yFixPrompt(
  issue: A11yIssue,
  pageUrl: string,
  locale: Locale = 'en'
): string {
  const isZh = locale === 'zh'
  const lines = [
    isZh
      ? `## 无障碍问题修复上下文（${issue.wcag} · Gripper A11y）`
      : `## Accessibility Fix Context (${issue.wcag} · Gripper A11y)`,
    '',
    isZh ? `- **页面地址**: ${pageUrl}` : `- **Page**: ${pageUrl}`,
    isZh ? `- **规则编号**: \`${issue.ruleId}\` (${issue.wcag})` : `- **Rule**: \`${issue.ruleId}\` (${issue.wcag})`,
    isZh ? `- **严重级别**: ${issue.severity}` : `- **Severity**: ${issue.severity}`,
    ...(issue.selector
      ? [isZh ? `- **目标选择器**: \`${issue.selector}\`` : `- **Selector**: \`${issue.selector}\``]
      : []),
    isZh ? `- **问题详情**: ${issue.detail}` : `- **Detail**: ${issue.detail}`,
    ...(issue.snippet
      ? ['', '```html', issue.snippet, '```']
      : []),
    '',
    isZh
      ? '> 请在代码库中找到上述元素，按照对应 WCAG 标准修复该无障碍问题，同时保持现有视觉风格与交互体验不变。'
      : '> Please locate this element in the codebase and fix the WCAG accessibility issue above while preserving its visual design and interaction.',
  ]
  return lines.join('\n')
}

/**
 * 导出整页 A11y 体检报告为 Markdown（支持中英文）
 */
export function buildA11yReportMarkdown(report: A11yReport, locale: Locale = 'en'): string {
  const isZh = locale === 'zh'
  const lines = [
    isZh
      ? `# 无障碍体检报告 (A11y Audit) — ${report.pageTitle || report.pageUrl}`
      : `# Accessibility Audit Report — ${report.pageTitle || report.pageUrl}`,
    isZh
      ? `> 由 Gripper 检测 · 健康评分：${report.score}/100 · 错误 ${report.counts.error} / 警告 ${report.counts.warning} / 提示 ${report.counts.info}`
      : `> Audited by Gripper · Score: ${report.score}/100 · ${report.counts.error} errors / ${report.counts.warning} warnings / ${report.counts.info} info`,
    '',
  ]

  if (report.issues.length === 0) {
    lines.push(
      isZh
        ? '未检测到明显 WCAG 2.1/2.2 无障碍问题。'
        : 'No automated WCAG 2.1/2.2 accessibility issues detected.'
    )
    return lines.join('\n')
  }

  for (const issue of report.issues) {
    const loc = issue.selector ? ` \`${issue.selector}\`` : ''
    lines.push(`- **[${issue.severity.toUpperCase()} · ${issue.wcag}]**${loc} — ${issue.detail}`)
  }

  return lines.join('\n')
}
