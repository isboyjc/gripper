import type { Locale } from '@/i18n'
import type { AIPromptMode, SelectedElementInfo } from '@/types'

const ALLOWED_HTML_ATTRS = new Set([
  'id',
  'class',
  'role',
  'type',
  'href',
  'alt',
  'placeholder',
  'aria-label',
  'data-testid',
])

/**
 * 将 DOM 元素精简为对 AI 高信噪比的轻量 HTML 片段
 * - 去除噪声属性（style/data-reactid/超长 SVG path 等）
 * - 控制递归深度与节点数量，节省 Token
 */
export function buildCompactDomSnippet(element: Element, maxDepth = 3, maxChars = 1600): string {
  const serialize = (el: Element, depth: number): string => {
    const tag = el.tagName.toLowerCase()
    if (tag === 'script' || tag === 'style' || tag === 'noscript' || el.id === 'gripper-root') {
      return ''
    }

    const attrs: string[] = []
    for (const attr of Array.from(el.attributes)) {
      if (!ALLOWED_HTML_ATTRS.has(attr.name)) continue
      let val = attr.value.trim()
      if (!val) continue
      if (attr.name === 'class' && val.length > 80) {
        val = val.split(/\s+/).slice(0, 6).join(' ')
      } else if (val.length > 80) {
        val = val.slice(0, 77) + '...'
      }
      attrs.push(`${attr.name}="${val}"`)
    }

    const openTag = attrs.length > 0 ? `<${tag} ${attrs.join(' ')}>` : `<${tag}>`
    const indent = '  '.repeat(depth)

    if (tag === 'svg') {
      const rect = el.getBoundingClientRect()
      const sizeHint = rect.width > 0 ? ` <!-- ${Math.round(rect.width)}x${Math.round(rect.height)} icon -->` : ''
      return `${indent}<svg${attrs.length ? ' ' + attrs.join(' ') : ''}>${sizeHint}</svg>`
    }

    if (tag === 'img' || tag === 'input' || tag === 'br' || tag === 'hr') {
      return `${indent}${openTag}`
    }

    if (depth >= maxDepth) {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60)
      return `${indent}${openTag}${text ? text : '...'}</${tag}>`
    }

    const childParts: string[] = []
    let count = 0
    for (const child of Array.from(el.childNodes)) {
      if (count >= 8) {
        childParts.push(`${'  '.repeat(depth + 1)}<!-- ...more children -->`)
        break
      }
      if (child.nodeType === Node.TEXT_NODE) {
        const text = (child.textContent || '').replace(/\s+/g, ' ').trim()
        if (text) {
          childParts.push(`${'  '.repeat(depth + 1)}${text.slice(0, 100)}`)
          count++
        }
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const serialized = serialize(child as Element, depth + 1)
        if (serialized) {
          childParts.push(serialized)
          count++
        }
      }
    }

    if (childParts.length === 0) {
      return `${indent}${openTag}</${tag}>`
    }
    if (childParts.length === 1 && !childParts[0].includes('\n') && childParts[0].trim().length < 70) {
      return `${indent}${openTag}${childParts[0].trim()}</${tag}>`
    }
    return `${indent}${openTag}\n${childParts.join('\n')}\n${indent}</${tag}>`
  }

  const output = serialize(element, 0)
  return output.length > maxChars ? `${output.slice(0, maxChars)}\n<!-- truncated -->` : output
}

/**
 * 轻量估算 Prompt 的约略 Token 数（兼容中英文与代码混合文本）
 */
export function estimateTokenCount(text: string): number {
  let cjk = 0
  let other = 0
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (code >= 0x4e00 && code <= 0x9fff) cjk++
    else other++
  }
  return Math.max(1, Math.round(cjk / 1.4 + other / 4))
}

/**
 * 为 Cursor / Claude Code / Antigravity / v0 生成结构化 AI 上下文 Prompt
 * 严格跟随插件当前中英文语言设置输出对应语言内容
 */
export function buildAIContextPrompt(
  info: SelectedElementInfo,
  mode: AIPromptMode = 'replicate',
  liveEdits?: Record<string, string>,
  locale: Locale = 'en'
): string {
  const isZh = locale === 'zh'
  const lines: string[] = []
  const fw = info.frameworkInfo

  const headerTitle = isZh
    ? mode === 'fix'
      ? '## UI 元素排查与修复上下文（由 Gripper 提取）'
      : mode === 'spec'
        ? '## UI 组件设计规范（由 Gripper 提取）'
        : '## UI 组件复刻上下文（由 Gripper 提取）'
    : mode === 'fix'
      ? '## UI Element Debug / Fix Context (via Gripper)'
      : mode === 'spec'
        ? '## UI Component Design Specification (via Gripper)'
        : '## UI Component Context for AI Implementation (via Gripper)'

  lines.push(headerTitle)
  lines.push('')

  // 元信息与框架源码坐标
  if (info.pageUrl) {
    lines.push(isZh ? `- **页面地址**: ${info.pageUrl}` : `- **Page**: ${info.pageUrl}`)
  }
  lines.push(
    isZh
      ? `- **选择器**: \`${info.selector}\`${info.inShadowDom ? ' *（位于 Shadow DOM 内部）*' : ''}`
      : `- **Selector**: \`${info.selector}\`${info.inShadowDom ? ' *(inside Shadow DOM)*' : ''}`
  )
  if (info.dimensions) {
    lines.push(
      isZh
        ? `- **元素尺寸**: \`${info.dimensions.width}px × ${info.dimensions.height}px\``
        : `- **Dimensions**: \`${info.dimensions.width}px × ${info.dimensions.height}px\``
    )
  }
  if (fw) {
    const stackStr = fw.componentStack.length > 0 ? fw.componentStack.join(' < ') : fw.componentName
    lines.push(
      isZh
        ? `- **框架组件 (${fw.framework})**: \`<${fw.componentName} />\`（组件栈：\`${stackStr}\`）`
        : `- **Framework Component (${fw.framework})**: \`<${fw.componentName} />\` (stack: \`${stackStr}\`)`
    )
    if (fw.sourceFile) {
      const loc = fw.sourceLine ? `${fw.sourceFile}:${fw.sourceLine}` : fw.sourceFile
      lines.push(isZh ? `- **源码位置**: \`${loc}\`` : `- **Source File**: \`${loc}\``)
    }
  }
  if (info.contrast) {
    lines.push(
      isZh
        ? `- **WCAG 对比度**: \`${info.contrast.ratio}:1\`（${info.contrast.level}，前景 \`${info.contrast.foreground}\` / 背景 \`${info.contrast.background}\`）`
        : `- **WCAG Contrast**: \`${info.contrast.ratio}:1\` (${info.contrast.level}, fg \`${info.contrast.foreground}\` on bg \`${info.contrast.background}\`)`
    )
  }

  // 如果用户在 Gripper Live Edit 中做过可视化样式微调，重点列出 Diff！
  const editEntries = liveEdits
    ? Object.entries(liveEdits).filter(([, val]) => val.trim() !== '')
    : []
  if (editEntries.length > 0) {
    lines.push('')
    lines.push(
      isZh
        ? '### 期望样式改动（实时微调 Diff）'
        : '### Requested Visual Adjustments (Live Edit Diff)'
    )
    lines.push('```css')
    for (const [prop, val] of editEntries) {
      lines.push(`${prop}: ${val};`)
    }
    lines.push('```')
  }

  // Tailwind 类名
  if (info.tailwindClasses) {
    lines.push('')
    lines.push(isZh ? '### Tailwind CSS 类名' : '### Tailwind CSS Classes')
    lines.push(`\`${info.tailwindClasses}\``)
  }

  // 关键计算样式
  if (info.computedStyles && Object.keys(info.computedStyles).length > 0) {
    lines.push('')
    lines.push(isZh ? '### 关键计算样式 (Computed CSS)' : '### Computed CSS')
    lines.push('```css')
    for (const [prop, val] of Object.entries(info.computedStyles)) {
      lines.push(`${prop}: ${val};`)
    }
    lines.push('```')
  }

  // 盒模型与色板/排版摘要
  const { margin, border, padding, content } = info.boxModel
  lines.push('')
  lines.push(isZh ? '### 盒模型与设计 Token' : '### Box Model & Design Tokens')
  lines.push(
    isZh
      ? `- **内容区**: \`${content.width}×${content.height}px\` | **内边距**: \`${Math.round(padding.top)} ${Math.round(padding.right)} ${Math.round(padding.bottom)} ${Math.round(padding.left)}px\` | **外边距**: \`${Math.round(margin.top)} ${Math.round(margin.right)} ${Math.round(margin.bottom)} ${Math.round(margin.left)}px\` | **边框**: \`${Math.round(border.top)}px\``
      : `- **Content**: \`${content.width}×${content.height}px\` | **Padding**: \`${Math.round(padding.top)} ${Math.round(padding.right)} ${Math.round(padding.bottom)} ${Math.round(padding.left)}px\` | **Margin**: \`${Math.round(margin.top)} ${Math.round(margin.right)} ${Math.round(margin.bottom)} ${Math.round(margin.left)}px\` | **Border**: \`${Math.round(border.top)}px\``
  )

  const uniqueColors = Array.from(new Map(info.colors.map((c) => [c.hex, c])).values()).slice(0, 6)
  if (uniqueColors.length > 0) {
    const colorSummary = uniqueColors
      .map((c) => `\`${c.hex}\`${c.tailwind ? ` (${c.tailwind})` : ''}`)
      .join(', ')
    lines.push(isZh ? `- **核心配色**: ${colorSummary}` : `- **Colors**: ${colorSummary}`)
  }

  if (info.typography.length > 0) {
    const t0 = info.typography[0]
    const family = t0.fontFamily.split(',')[0].replace(/['"]/g, '').trim()
    lines.push(
      isZh
        ? `- **排版样式**: \`${family}\`，字号 \`${t0.fontSize}\`，字重 \`${t0.fontWeight}\`，行高 \`${t0.lineHeight}\``
        : `- **Typography**: \`${family}\`, size \`${t0.fontSize}\`, weight \`${t0.fontWeight}\`, line-height \`${t0.lineHeight}\``
    )
  }

  // 精简 DOM 结构（Fix 和 Replicate 模式最有价值）
  if (info.domSnippet && mode !== 'spec') {
    lines.push('')
    lines.push(isZh ? '### 精简 HTML 结构' : '### Compact HTML Structure')
    lines.push('```html')
    lines.push(info.domSnippet)
    lines.push('```')
  }

  // 末尾追加一句清晰指令引导
  lines.push('')
  if (mode === 'fix') {
    lines.push(
      isZh
        ? '> 请在代码库中定位上述组件，保留现有设计 Token，并按照上方的样式改动要求修复其视觉与布局问题。'
        : '> Please locate this component in the codebase and update its styling/layout to match the requested adjustments above while preserving existing design tokens.'
    )
  } else if (mode === 'replicate') {
    lines.push(
      isZh
        ? '> 请参考上述 DOM 结构、间距、排版与视觉 Token，1:1 实现一个结构清晰且响应式的组件。'
        : '> Please implement a clean, responsive component matching the structure, spacing, typography, and visual tokens above.'
    )
  } else {
    lines.push(
      isZh
        ? '> 请严格参考以上设计 Token、间距、排版与对比度指标进行设计交付或 UI 开发。'
        : '> Reference these exact design tokens, spacing, typography, and contrast metrics for design handoff or UI generation.'
    )
  }

  return lines.join('\n')
}
