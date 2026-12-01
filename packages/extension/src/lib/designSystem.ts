import type { Locale } from '@/i18n'
import type {
  DesignLintIssue,
  DesignSystemReport,
  DesignTokenColor,
  DesignTokenExportFormat,
} from '@/types'
import { getContrastRatio, parseColor } from './color'
import { getLogicalParent, queryAllDeep } from './shadowDom'

const IGNORE_TAGS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'META', 'LINK', 'HEAD', 'TITLE', 'BR', 'HR', 'SVG', 'PATH',
])

const TEXT_LEAF_TAGS = new Set([
  'P', 'SPAN', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'A', 'LI', 'BUTTON', 'LABEL', 'TD', 'TH',
])

function safeSelector(el: Element): string {
  if (el.id) {
    try {
      return `#${CSS.escape(el.id)}`
    } catch {
      return `#${el.id}`
    }
  }
  const tag = el.tagName.toLowerCase()
  const cls = Array.from(el.classList).slice(0, 2)
  if (cls.length > 0) {
    try {
      return `${tag}.${cls.map((c) => CSS.escape(c)).join('.')}`
    } catch {
      return `${tag}.${cls.join('.')}`
    }
  }
  return tag
}

function getEffectiveBg(el: Element): string {
  let curr: Element | null = el
  let guard = 0
  while (curr && guard < 15) {
    const bg = window.getComputedStyle(curr).backgroundColor
    const parsed = parseColor(bg)
    if (parsed && parsed.alpha > 0.15) return bg
    curr = getLogicalParent(curr)
    guard++
  }
  return '#FFFFFF'
}

function colorSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b) / 255
  const min = Math.min(r, g, b) / 255
  if (max === min) return 0
  const d = max - min
  const l = (max + min) / 2
  return l > 0.5 ? d / (2 - max - min) : d / (max + min)
}

function rgbDistance(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number }
): number {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2)
}

/**
 * 扫描整页生成 Design System Token 体系 + Design Lint 设计一致性体检报告
 */
export function scanPageDesignSystem(maxNodes = 900): DesignSystemReport {
  const nodes = queryAllDeep(document, maxNodes)

  const colorStats = new Map<
    string,
    {
      hex: string
      rgb: string
      hsl: string
      oklch: string
      tailwind: string
      r: number
      g: number
      b: number
      bgCount: number
      textCount: number
      borderCount: number
      total: number
      sampleSelector?: string
    }
  >()

  const fontFamilies = new Map<string, { name: string; count: number; isLoaded: boolean }>()
  const typeScale = new Map<
    string,
    { fontFamily: string; fontSize: string; fontSizePx: number; fontWeight: string; lineHeight: string; count: number }
  >()
  const radiusStats = new Map<number, { value: string; px: number; count: number; sampleSelector: string }>()
  const spacingStats = new Map<number, { px: number; count: number; sampleSelector: string }>()
  const shadowStats = new Map<string, { value: string; count: number }>()

  const loadedFonts = new Set<string>()
  try {
    if ('fonts' in document) {
      document.fonts.forEach((f) => {
        if (f.status === 'loaded') {
          loadedFonts.add(f.family.replace(/['"]/g, '').trim().toLowerCase())
        }
      })
    }
  } catch {
    // ignore
  }

  const lintIssues: DesignLintIssue[] = []
  const seenContrastSelectors = new Set<string>()
  let scannedElements = 0

  const recordColor = (
    raw: string,
    role: 'bg' | 'text' | 'border',
    selector: string
  ) => {
    const parsed = parseColor(raw)
    if (!parsed) return
    const existing = colorStats.get(parsed.hex)
    if (existing) {
      existing.total++
      if (role === 'bg') existing.bgCount++
      else if (role === 'text') existing.textCount++
      else existing.borderCount++
    } else {
      colorStats.set(parsed.hex, {
        hex: parsed.hex,
        rgb: parsed.rgb,
        hsl: parsed.hsl,
        oklch: parsed.oklch,
        tailwind: parsed.tailwind,
        r: parsed.r,
        g: parsed.g,
        b: parsed.b,
        bgCount: role === 'bg' ? 1 : 0,
        textCount: role === 'text' ? 1 : 0,
        borderCount: role === 'border' ? 1 : 0,
        total: 1,
        sampleSelector: selector,
      })
    }
  }

  const recordSpacing = (px: number, selector: string) => {
    const rounded = Math.round(px)
    if (rounded < 2 || rounded > 128) return
    const prev = spacingStats.get(rounded)
    if (prev) prev.count++
    else spacingStats.set(rounded, { px: rounded, count: 1, sampleSelector: selector })
  }

  for (const el of nodes) {
    if (IGNORE_TAGS.has(el.tagName.toUpperCase())) continue
    const rect = el.getBoundingClientRect()
    if (rect.width < 2 || rect.height < 2) continue

    const style = window.getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.05) {
      continue
    }

    scannedElements++
    const selector = safeSelector(el)

    // 1. 颜色采集
    recordColor(style.backgroundColor, 'bg', selector)
    if (parseFloat(style.borderTopWidth) > 0) {
      recordColor(style.borderTopColor, 'border', selector)
    }

    const hasDirectText = Array.from(el.childNodes).some(
      (n) => n.nodeType === Node.TEXT_NODE && (n.textContent || '').trim().length > 0
    )

    if (hasDirectText || TEXT_LEAF_TAGS.has(el.tagName.toUpperCase())) {
      recordColor(style.color, 'text', selector)

      // 字体与字号阶梯
      const primaryFont = style.fontFamily.split(',')[0].replace(/['"]/g, '').trim()
      if (primaryFont) {
        const key = primaryFont.toLowerCase()
        const existingFont = fontFamilies.get(key)
        if (existingFont) existingFont.count++
        else {
          fontFamilies.set(key, {
            name: primaryFont,
            count: 1,
            isLoaded: loadedFonts.has(key),
          })
        }

        const sizePx = Math.round(parseFloat(style.fontSize) || 14)
        const scaleKey = `${primaryFont}-${sizePx}-${style.fontWeight}`
        const existingScale = typeScale.get(scaleKey)
        if (existingScale) existingScale.count++
        else {
          typeScale.set(scaleKey, {
            fontFamily: primaryFont,
            fontSize: `${sizePx}px`,
            fontSizePx: sizePx,
            fontWeight: style.fontWeight,
            lineHeight: style.lineHeight,
            count: 1,
          })
        }
      }

      // Design Lint: 检查可见文本 WCAG 对比度
      if (hasDirectText && lintIssues.length < 30 && !seenContrastSelectors.has(selector)) {
        const bg = getEffectiveBg(el)
        const contrast = getContrastRatio(style.color, bg)
        const fontSize = parseFloat(style.fontSize) || 14
        const fontWeight = parseInt(style.fontWeight, 10) || 400
        const isLargeText = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700)
        const passed = contrast ? (isLargeText ? contrast.aaLarge : contrast.aa) : true

        if (contrast && !passed) {
          seenContrastSelectors.add(selector)
          lintIssues.push({
            id: `contrast-${lintIssues.length}`,
            kind: 'contrast',
            severity: 'error',
            value: `${contrast.ratio}:1`,
            detail: `${contrast.foreground} on ${contrast.background}`,
            selector,
          })
        }
      }
    }

    // 2. 圆角阶梯
    const radiusVal = style.borderRadius
    if (radiusVal && radiusVal !== '0px' && !radiusVal.includes(' ')) {
      const rPx = Math.round(parseFloat(radiusVal) || 0)
      if (rPx > 0) {
        const normalizedPx = rPx >= 999 || radiusVal === '50%' ? 9999 : rPx
        const label = normalizedPx === 9999 ? '9999px' : `${normalizedPx}px`
        const existing = radiusStats.get(normalizedPx)
        if (existing) existing.count++
        else radiusStats.set(normalizedPx, { value: label, px: normalizedPx, count: 1, sampleSelector: selector })
      }
    }

    // 3. 间距阶梯（padding / gap）
    recordSpacing(parseFloat(style.paddingTop) || 0, selector)
    recordSpacing(parseFloat(style.paddingLeft) || 0, selector)
    recordSpacing(parseFloat(style.gap) || 0, selector)

    // 4. 阴影
    if (style.boxShadow && style.boxShadow !== 'none') {
      const existing = shadowStats.get(style.boxShadow)
      if (existing) existing.count++
      else shadowStats.set(style.boxShadow, { value: style.boxShadow, count: 1 })
    }
  }

  // 颜色按角色归类并排序
  const allColorsSorted = Array.from(colorStats.values()).sort((a, b) => b.total - a.total)
  const classifiedColors: DesignTokenColor[] = allColorsSorted.slice(0, 28).map((c) => {
    const sat = colorSaturation(c.r, c.g, c.b)
    let role: DesignTokenColor['role'] = 'surface'
    if (sat >= 0.35 && (c.bgCount > 0 || c.textCount > 0)) {
      role = 'brand'
    } else if (c.textCount >= c.bgCount && c.textCount >= c.borderCount) {
      role = 'text'
    } else if (c.borderCount > c.bgCount) {
      role = 'border'
    } else {
      role = 'surface'
    }
    return {
      hex: c.hex,
      rgb: c.rgb,
      hsl: c.hsl,
      oklch: c.oklch,
      tailwind: c.tailwind,
      count: c.total,
      role,
    }
  })

  // Design Lint 2: 近似色冗余检测（高频率主色 vs 低频率漂移色）
  const topColors = allColorsSorted.slice(0, 20)
  const nearDupPairs = new Set<string>()
  for (let i = 0; i < topColors.length; i++) {
    for (let j = i + 1; j < topColors.length; j++) {
      const a = topColors[i]
      const b = topColors[j]
      const dist = rgbDistance(a, b)
      if (dist > 0 && dist <= 16 && b.total <= Math.max(3, Math.floor(a.total * 0.35))) {
        const pairKey = `${a.hex}-${b.hex}`
        if (!nearDupPairs.has(pairKey) && lintIssues.filter((x) => x.kind === 'near-color').length < 5) {
          nearDupPairs.add(pairKey)
          lintIssues.push({
            id: `near-color-${pairKey}`,
            kind: 'near-color',
            severity: 'warning',
            value: `${b.hex} ≈ ${a.hex}`,
            detail: `${b.total}× vs ${a.total}×`,
            selector: b.sampleSelector,
          })
        }
      }
    }
  }

  // Design Lint 3: 非标准异常圆角（非 2/4/6/8/10/12/16/20/24/32/9999 且出现次数少）
  const standardRadii = new Set([2, 3, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 9999])
  for (const r of radiusStats.values()) {
    if (!standardRadii.has(r.px) && r.px < 48 && r.count <= 3) {
      if (lintIssues.filter((x) => x.kind === 'outlier-radius').length < 4) {
        lintIssues.push({
          id: `radius-${r.px}`,
          kind: 'outlier-radius',
          severity: 'info',
          value: r.value,
          detail: `${r.count}×`,
          selector: r.sampleSelector,
        })
      }
    }
  }

  // Design Lint 4: 过多字体族混用
  const fontsSorted = Array.from(fontFamilies.values()).sort((a, b) => b.count - a.count)
  if (fontsSorted.length > 3) {
    lintIssues.push({
      id: 'font-proliferation',
      kind: 'font-count',
      severity: 'warning',
      value: `${fontsSorted.length} fonts`,
      detail: fontsSorted.slice(0, 4).map((f) => f.name).join(', '),
    })
  }

  // 计算设计一致性评分（100 分起扣）
  let penalty = 0
  for (const issue of lintIssues) {
    if (issue.severity === 'error') penalty += 6
    else if (issue.severity === 'warning') penalty += 4
    else penalty += 2
  }
  const score = Math.max(40, Math.min(100, 100 - penalty))

  // 判断主间距基准（4px vs 8px）
  const spacingsSorted = Array.from(spacingStats.values()).sort((a, b) => b.count - a.count)
  const spacingTotal = spacingsSorted.reduce((acc, s) => acc + s.count, 0)
  const mult4 = spacingsSorted
    .filter((s) => s.px % 4 === 0)
    .reduce((acc, s) => acc + s.count, 0)
  const gridBase = spacingTotal > 0 && mult4 / spacingTotal >= 0.65 ? '4px' : 'custom'

  return {
    pageUrl: window.location.href,
    pageTitle: document.title,
    scannedElements,
    score,
    gridBase,
    colors: classifiedColors,
    fonts: fontsSorted.slice(0, 8),
    typeScale: Array.from(typeScale.values())
      .sort((a, b) => b.fontSizePx - a.fontSizePx)
      .slice(0, 10),
    radii: Array.from(radiusStats.values())
      .sort((a, b) => a.px - b.px)
      .slice(0, 8)
      .map(({ value, px, count }) => ({ value, px, count })),
    spacings: spacingsSorted
      .slice(0, 10)
      .sort((a, b) => a.px - b.px)
      .map(({ px, count }) => ({ value: `${px}px`, px, count })),
    shadows: Array.from(shadowStats.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    lintIssues,
    scannedAt: Date.now(),
  }
}

/**
 * 将 DesignSystemReport 导出为 4 种工程即用格式
 */
export function exportDesignTokens(
  report: DesignSystemReport,
  format: DesignTokenExportFormat,
  locale: Locale = 'en'
): string {
  const brandColors = report.colors.filter((c) => c.role === 'brand').slice(0, 6)
  const surfaceColors = report.colors.filter((c) => c.role === 'surface').slice(0, 5)
  const textColors = report.colors.filter((c) => c.role === 'text').slice(0, 5)
  const borderColors = report.colors.filter((c) => c.role === 'border').slice(0, 3)

  if (format === 'tailwind-v4') {
    const lines = [
      `/* Generated by Gripper from ${report.pageUrl} */`,
      '@theme {',
    ]
    brandColors.forEach((c, i) => lines.push(`  --color-brand-${i + 1}: ${c.oklch || c.hex}; /* ${c.hex} */`))
    surfaceColors.forEach((c, i) => lines.push(`  --color-surface-${i + 1}: ${c.hex};`))
    textColors.forEach((c, i) => lines.push(`  --color-ink-${i + 1}: ${c.hex};`))
    borderColors.forEach((c, i) => lines.push(`  --color-line-${i + 1}: ${c.hex};`))
    if (report.fonts[0]) {
      lines.push(`  --font-sans: "${report.fonts[0].name}", system-ui, sans-serif;`)
    }
    report.radii.slice(0, 5).forEach((r, i) => {
      lines.push(`  --radius-token-${i + 1}: ${r.value};`)
    })
    lines.push('}')
    return lines.join('\n')
  }

  if (format === 'css-vars') {
    const lines = [
      `/* Generated by Gripper from ${report.pageUrl} */`,
      ':root {',
    ]
    if (surfaceColors[0]) lines.push(`  --background: ${surfaceColors[0].hex};`)
    if (textColors[0]) lines.push(`  --foreground: ${textColors[0].hex};`)
    if (brandColors[0]) lines.push(`  --primary: ${brandColors[0].hex};`)
    if (brandColors[1]) lines.push(`  --accent: ${brandColors[1].hex};`)
    if (borderColors[0]) lines.push(`  --border: ${borderColors[0].hex};`)
    if (report.fonts[0]) lines.push(`  --font-sans: "${report.fonts[0].name}", sans-serif;`)
    if (report.radii[0]) lines.push(`  --radius: ${report.radii[0].value};`)
    report.shadows.slice(0, 2).forEach((s, i) => {
      lines.push(`  --shadow-${i + 1}: ${s.value};`)
    })
    lines.push('}')
    return lines.join('\n')
  }

  if (format === 'w3c-json') {
    const tokens: Record<string, unknown> = {
      $metadata: { source: report.pageUrl, generator: 'Gripper', score: report.score },
      color: {
        brand: Object.fromEntries(
          brandColors.map((c, i) => [`brand-${i + 1}`, { $value: c.hex, $type: 'color' }])
        ),
        surface: Object.fromEntries(
          surfaceColors.map((c, i) => [`surface-${i + 1}`, { $value: c.hex, $type: 'color' }])
        ),
        text: Object.fromEntries(
          textColors.map((c, i) => [`text-${i + 1}`, { $value: c.hex, $type: 'color' }])
        ),
      },
      typography: {
        fontFamily: Object.fromEntries(
          report.fonts.slice(0, 3).map((f, i) => [`font-${i + 1}`, { $value: f.name, $type: 'fontFamily' }])
        ),
      },
      borderRadius: Object.fromEntries(
        report.radii.map((r, i) => [`radius-${i + 1}`, { $value: r.value, $type: 'dimension' }])
      ),
      spacing: Object.fromEntries(
        report.spacings.map((s, i) => [`space-${i + 1}`, { $value: s.value, $type: 'dimension' }])
      ),
    }
    return JSON.stringify(tokens, null, 2)
  }

  // 'ai-markdown' (DESIGN.md) — 跟随插件中英文切换
  if (locale === 'zh') {
    const lines = [
      `# 全站设计规范 (Design System) — ${report.pageTitle || report.pageUrl}`,
      `> 由 Gripper 提取 · 一致性评分：${report.score}/100 · 间距基准：${report.gridBase}`,
      '',
      '## 色彩体系',
      ...brandColors.map(
        (c, i) => `- **品牌色 ${i + 1}**: \`${c.hex}\` / \`${c.oklch}\`（Tailwind: \`${c.tailwind}\`，出现 ${c.count} 次）`
      ),
      ...surfaceColors.map((c, i) => `- **背景/表面色 ${i + 1}**: \`${c.hex}\`（出现 ${c.count} 次）`),
      ...textColors.map((c, i) => `- **文字色 ${i + 1}**: \`${c.hex}\`（出现 ${c.count} 次）`),
      '',
      '## 字体与字号阶梯',
      `- **主要字体**: ${report.fonts.map((f) => `\`${f.name}\``).join(', ') || 'system-ui'}`,
      ...report.typeScale
        .slice(0, 6)
        .map(
          (ts) =>
            `- \`${ts.fontSize}\` / 字重 \`${ts.fontWeight}\` / 行高 \`${ts.lineHeight}\`（${ts.fontFamily}，${ts.count} 次）`
        ),
      '',
      '## 圆角、间距与阴影',
      `- **常用圆角**: ${report.radii.map((r) => `\`${r.value}\``).join(', ') || '无'}`,
      `- **常用间距**: ${report.spacings.map((s) => `\`${s.value}\``).join(', ') || '无'}`,
      ...(report.shadows.length > 0 ? [`- **主阴影**: \`${report.shadows[0].value}\``] : []),
    ]
    return lines.join('\n')
  }

  const lines = [
    `# Design System Specification — ${report.pageTitle || report.pageUrl}`,
    `> Extracted by Gripper · Consistency Score: ${report.score}/100 · Spacing Grid: ${report.gridBase}`,
    '',
    '## Color Palette',
    ...brandColors.map((c, i) => `- **Brand ${i + 1}**: \`${c.hex}\` / \`${c.oklch}\` (Tailwind: \`${c.tailwind}\`, used ${c.count}×)`),
    ...surfaceColors.map((c, i) => `- **Surface ${i + 1}**: \`${c.hex}\` (used ${c.count}×)`),
    ...textColors.map((c, i) => `- **Text ${i + 1}**: \`${c.hex}\` (used ${c.count}×)`),
    '',
    '## Typography Scale',
    `- **Primary Fonts**: ${report.fonts.map((f) => `\`${f.name}\``).join(', ') || 'system-ui'}`,
    ...report.typeScale
      .slice(0, 6)
      .map((ts) => `- \`${ts.fontSize}\` / weight \`${ts.fontWeight}\` / line-height \`${ts.lineHeight}\` (${ts.fontFamily}, ${ts.count}×)`),
    '',
    '## Geometry & Elevation',
    `- **Border Radii**: ${report.radii.map((r) => `\`${r.value}\``).join(', ') || 'none'}`,
    `- **Common Spacings**: ${report.spacings.map((s) => `\`${s.value}\``).join(', ') || 'none'}`,
    ...(report.shadows.length > 0
      ? [`- **Primary Shadow**: \`${report.shadows[0].value}\``]
      : []),
  ]
  return lines.join('\n')
}
