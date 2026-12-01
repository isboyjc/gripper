import type {
  AssetInfo,
  BoxModelInfo,
  ColorInfo,
  DocumentNode,
  FrameworkInfo,
  SelectedElementInfo,
  TypographyInfo,
} from '@/types'
import { getContrastRatio, parseColor } from './color'
import { stylesToTailwind } from './tailwind'
import { getLogicalChildren, getLogicalParent, isInShadowDom } from './shadowDom'
import { buildCompactDomSnippet } from './aiContext'

const PROBE_REQUEST_EVENT = 'gripper:detect-framework'
const PROBE_ATTR = 'data-gripper-probe'
const PROBE_RESULT_ATTR = 'data-gripper-fw-result'

function safeCssEscape(value: string): string {
  try {
    if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
      return CSS.escape(value)
    }
  } catch {
    // ignore
  }
  return value.replace(/[^a-zA-Z0-9_-]/g, '\\$&')
}

function parsePx(value: string): number {
  return parseFloat(value.replace('px', '')) || 0
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function toAbsoluteUrl(url: string): string {
  if (!url || url.startsWith('data:') || url.startsWith('blob:') || /^https?:\/\//i.test(url)) {
    return url
  }
  try {
    return new URL(url, window.location.href).href
  } catch {
    return url
  }
}

function extractNextImageUrl(url: string): string {
  try {
    if (url.includes('/_next/image')) {
      const urlObj = new URL(url, window.location.origin)
      const originalUrl = urlObj.searchParams.get('url')
      if (originalUrl) {
        return toAbsoluteUrl(decodeURIComponent(originalUrl))
      }
    }
  } catch {
    // ignore
  }
  return url
}

function extractNuxtImageUrl(url: string): string {
  try {
    if (url.includes('/_ipx/') || url.includes('/_nuxt/image/')) {
      const match = url.match(/\/_(?:ipx|nuxt\/image)\/[^/]*\/(.+)/)
      if (match?.[1]) {
        return toAbsoluteUrl(decodeURIComponent(match[1]))
      }
    }
  } catch {
    // ignore
  }
  return url
}

function unwrapFrameworkImageUrl(url: string): string {
  return toAbsoluteUrl(extractNuxtImageUrl(extractNextImageUrl(url)))
}

/**
 * 同步触发 MAIN world 桥接脚本探测 React / Vue / Svelte / Astro 组件名与源码路径
 * 通过共享 DOM 属性 + 普通 Event 跨 Chrome/Edge/Firefox 隔离世界，执行完毕当帧立即清理，零残留
 */
export function probeFrameworkInfoSync(element: Element): FrameworkInfo | undefined {
  if (typeof window === 'undefined' || !element.isConnected) return undefined

  let detected: FrameworkInfo | undefined

  try {
    document.documentElement.removeAttribute(PROBE_RESULT_ATTR)
    element.setAttribute(PROBE_ATTR, '1')
    window.dispatchEvent(new Event(PROBE_REQUEST_EVENT))
    const raw = document.documentElement.getAttribute(PROBE_RESULT_ATTR)
    if (raw) {
      const parsed = JSON.parse(raw) as FrameworkInfo
      if (parsed && parsed.componentName) {
        detected = parsed
      }
    }
  } catch {
    // ignore
  } finally {
    element.removeAttribute(PROBE_ATTR)
    document.documentElement.removeAttribute(PROBE_RESULT_ATTR)
  }

  return detected
}

/**
 * 计算准确的盒模型（Content 区域正确减去 border 和 padding）
 */
export function getBoxModel(element: Element): BoxModelInfo {
  const computed = window.getComputedStyle(element)
  const rect = element.getBoundingClientRect()

  const margin = {
    top: parsePx(computed.marginTop),
    right: parsePx(computed.marginRight),
    bottom: parsePx(computed.marginBottom),
    left: parsePx(computed.marginLeft),
  }
  const border = {
    top: parsePx(computed.borderTopWidth),
    right: parsePx(computed.borderRightWidth),
    bottom: parsePx(computed.borderBottomWidth),
    left: parsePx(computed.borderLeftWidth),
  }
  const padding = {
    top: parsePx(computed.paddingTop),
    right: parsePx(computed.paddingRight),
    bottom: parsePx(computed.paddingBottom),
    left: parsePx(computed.paddingLeft),
  }

  const contentWidth = Math.max(
    0,
    Math.round(rect.width - border.left - border.right - padding.left - padding.right)
  )
  const contentHeight = Math.max(
    0,
    Math.round(rect.height - border.top - border.bottom - padding.top - padding.bottom)
  )

  return {
    margin,
    border,
    padding,
    content: { width: contentWidth, height: contentHeight },
  }
}

export function generateSelector(element: Element): string {
  const tag = element.tagName.toLowerCase()
  if (element.id) return `${tag}#${element.id}`
  if (element.classList.length > 0) {
    return `${tag}.${Array.from(element.classList).slice(0, 3).join('.')}`
  }
  return tag
}

function getAssetSelector(element: Element): string {
  if (element.id) return `#${safeCssEscape(element.id)}`
  const tag = element.tagName.toLowerCase()
  const classes = Array.from(element.classList)
    .slice(0, 2)
    .map((c) => safeCssEscape(c))
  return classes.length > 0 ? `${tag}.${classes.join('.')}` : tag
}

function getDocumentNode(element: Element): DocumentNode {
  return {
    tagName: element.tagName.toLowerCase(),
    id: element.id || undefined,
    className: typeof element.className === 'string' ? element.className : undefined,
    inShadowDom: isInShadowDom(element) || undefined,
  }
}

/**
 * 获取最多 5 级祖先节点（支持跨越开放 Shadow DOM 边界！）
 */
function getAncestors(element: Element): DocumentNode[] {
  const ancestors: DocumentNode[] = []
  let parent = getLogicalParent(element)
  let offset = 1
  while (parent && parent !== document.documentElement && ancestors.length < 5) {
    ancestors.unshift({ ...getDocumentNode(parent), ancestorOffset: offset })
    parent = getLogicalParent(parent)
    offset++
  }
  return ancestors
}

/**
 * 获取最多 6 个逻辑子节点（支持展开开放 ShadowRoot 子元素）
 */
function getChildNodes(element: Element): DocumentNode[] {
  const logical = getLogicalChildren(element).slice(0, 6)
  return logical.map((child, idx) => ({
    ...getDocumentNode(child),
    childIndex: idx,
  }))
}

function getEffectiveBackgroundColor(element: Element): string {
  let current: Element | null = element
  let guard = 0
  while (current && guard < 20) {
    const bg = window.getComputedStyle(current).backgroundColor
    const parsed = parseColor(bg)
    if (parsed && parsed.alpha > 0.1) {
      return bg
    }
    current = getLogicalParent(current)
    guard++
  }
  return '#FFFFFF'
}

export function detectTextLanguage(text: string): 'zh' | 'ja' | 'ko' | 'ar' | 'en' {
  if (/[\u4e00-\u9fff]/.test(text)) return 'zh'
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(text)) return 'ja'
  if (/[\uac00-\ud7af]/.test(text)) return 'ko'
  if (/[\u0600-\u06ff]/.test(text)) return 'ar'
  return 'en'
}

function getPreviewSampleForLanguage(lang: 'zh' | 'ja' | 'ko' | 'ar' | 'en'): string {
  switch (lang) {
    case 'zh':
      return '永驻心间 AaBbCc'
    case 'ja':
      return 'こんにちは AaBb'
    case 'ko':
      return '안녕하세요 AaBb'
    case 'ar':
      return 'مرحبا بالعالم'
    default:
      return 'AaBbCcDdEeFf'
  }
}

function extractWebFontUrls(): Map<string, string> {
  const map = new Map<string, string>()
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList | null = null
      try {
        rules = sheet.cssRules
      } catch {
        continue
      }
      if (!rules) continue
      const sheetBase = sheet.href || window.location.href

      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSFontFaceRule) {
          const family = rule.style
            .getPropertyValue('font-family')
            .replace(/['"]/g, '')
            .trim()
            .toLowerCase()
          const src = rule.style.getPropertyValue('src')
          const urlMatch = src.match(/url\(["']?([^"')]+)["']?\)/)
          if (family && urlMatch?.[1] && !map.has(family)) {
            try {
              map.set(family, new URL(urlMatch[1], sheetBase).href)
            } catch {
              map.set(family, urlMatch[1])
            }
          }
        }
      }
    }
  } catch {
    // ignore
  }
  return map
}

function getLoadedFontSet(): Set<string> {
  const set = new Set<string>()
  try {
    if ('fonts' in document) {
      document.fonts.forEach((face) => {
        if (face.status === 'loaded') {
          set.add(face.family.replace(/['"]/g, '').trim().toLowerCase())
        }
      })
    }
  } catch {
    // ignore
  }
  return set
}

function getStructuredTextContent(element: Element): string | undefined {
  const lines: string[] = []
  const blockTags = new Set([
    'P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'TR', 'TD', 'TH',
    'ARTICLE', 'SECTION', 'HEADER', 'FOOTER', 'BLOCKQUOTE', 'PRE', 'BR',
  ])
  let currentLine: string[] = []

  const flushLine = () => {
    if (currentLine.length > 0) {
      const text = currentLine.join(' ').replace(/\s+/g, ' ').trim()
      if (text) lines.push(text)
      currentLine = []
    }
  }

  const collectText = (node: Node, depth: number) => {
    if (depth > 15) return
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent || '').replace(/\s+/g, ' ').trim()
      if (text) currentLine.push(text)
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element
      const tag = el.tagName
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG') return
      if (el.id === 'gripper-root') return
      if (tag === 'BR') {
        flushLine()
        return
      }
      if (blockTags.has(tag)) flushLine()
      for (const child of el.childNodes) {
        collectText(child, depth + 1)
      }
      if (blockTags.has(tag)) flushLine()
    }
  }

  collectText(element, 0)
  flushLine()

  let result = lines.join('\n')
  if (result.length > 10000) result = result.slice(0, 10000) + '...'
  return result.length > 0 ? result : undefined
}

function getCleanComputedStyles(element: Element): Record<string, string> {
  const computed = window.getComputedStyle(element)
  const importantProps = [
    'display', 'position', 'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height',
    'padding', 'margin', 'border', 'border-radius',
    'background-color', 'background-image',
    'color', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align',
    'flex-direction', 'justify-content', 'align-items', 'gap', 'flex-wrap',
    'grid-template-columns', 'grid-template-rows', 'grid-gap',
    'overflow', 'z-index', 'opacity',
    'box-shadow', 'transform', 'transition', 'animation',
  ]

  const styles: Record<string, string> = {}
  for (const prop of importantProps) {
    const value = computed.getPropertyValue(prop)?.trim()
    if (
      !value ||
      value === 'none' ||
      value === 'normal' ||
      value === 'auto' ||
      value === '0px' ||
      value === 'visible' ||
      value === 'static' ||
      value === 'rgba(0, 0, 0, 0)' ||
      value === '0s' ||
      value.startsWith('0px none') ||
      value.startsWith('0s ease 0s')
    ) {
      continue
    }
    if (prop === 'opacity' && value === '1') continue
    if (prop === 'flex-direction' && computed.display !== 'flex' && computed.display !== 'inline-flex') continue
    if (prop === 'flex-wrap' && value === 'nowrap') continue
    styles[prop] = value
  }
  return styles
}

const MAX_TRAVERSE_NODES = 600
const TEXT_TAGS = new Set([
  'P', 'SPAN', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'A', 'LI', 'TD', 'TH', 'LABEL', 'BUTTON', 'STRONG', 'EM',
])

export function analyzeElement(element: Element): SelectedElementInfo {
  const rect = element.getBoundingClientRect()
  const boxModel = getBoxModel(element)
  const computedStyles = getCleanComputedStyles(element)
  const tailwindClasses = stylesToTailwind(computedStyles, boxModel)
  const textContent = getStructuredTextContent(element)
  const pageLanguage = detectTextLanguage(
    textContent?.slice(0, 200) || document.body?.innerText?.slice(0, 200) || ''
  )
  const previewText = getPreviewSampleForLanguage(pageLanguage)
  const frameworkInfo = probeFrameworkInfoSync(element)
  const domSnippet = buildCompactDomSnippet(element)

  const elStyle = window.getComputedStyle(element)
  const effectiveBg = getEffectiveBackgroundColor(element)
  const contrast = getContrastRatio(elStyle.color, effectiveBg) || undefined

  const fontUrlMap = extractWebFontUrls()
  const loadedFonts = getLoadedFontSet()

  const colorMap = new Map<string, ColorInfo>()
  const typoMap = new Map<string, TypographyInfo>()
  const assets: AssetInfo[] = []
  const assetUrlSet = new Set<string>()
  const svgContentSet = new Set<string>()

  const pushColor = (rawValue: string, property: string) => {
    const parsed = parseColor(rawValue)
    if (!parsed) return
    const key = `${parsed.hex}-${property}`
    const existing = colorMap.get(key)
    if (existing) {
      existing.count = (existing.count || 1) + 1
    } else {
      colorMap.set(key, {
        hex: parsed.hex,
        rgb: parsed.rgb,
        hsl: parsed.hsl,
        oklch: parsed.oklch,
        tailwind: parsed.tailwind,
        alpha: parsed.alpha,
        property,
        count: 1,
      })
    }
  }

  const pushTypography = (computed: CSSStyleDeclaration) => {
    const primaryFont = computed.fontFamily.split(',')[0].replace(/['"]/g, '').trim()
    const key = `${primaryFont}-${computed.fontSize}-${computed.fontWeight}`
    if (typoMap.has(key)) return
    const fontLower = primaryFont.toLowerCase()
    typoMap.set(key, {
      fontFamily: computed.fontFamily,
      fontSize: computed.fontSize,
      fontWeight: computed.fontWeight,
      lineHeight: computed.lineHeight,
      letterSpacing: computed.letterSpacing,
      textAlign: computed.textAlign,
      color: computed.color,
      fontUrl: fontUrlMap.get(fontLower),
      isLoaded: loadedFonts.has(fontLower),
      previewText,
    })
  }

  const pushAsset = (asset: AssetInfo) => {
    if (!asset.url || assetUrlSet.has(asset.url)) return
    assetUrlSet.add(asset.url)
    assets.push(asset)
  }

  const descendants = Array.from(element.querySelectorAll('*'))
  const shadowDescendants = element.shadowRoot
    ? Array.from(element.shadowRoot.querySelectorAll('*'))
    : []
  const nodes = [element, ...shadowDescendants, ...descendants].slice(0, MAX_TRAVERSE_NODES)

  for (const node of nodes) {
    if (node.id === 'gripper-root' || node.closest('#gripper-root')) continue
    const tag = node.tagName.toUpperCase()
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'META' || tag === 'LINK') {
      continue
    }

    const style = node === element ? elStyle : window.getComputedStyle(node)

    pushColor(style.color, 'color')
    pushColor(style.backgroundColor, 'background-color')
    if (parsePx(style.borderTopWidth) > 0 || parsePx(style.borderLeftWidth) > 0) {
      pushColor(style.borderColor, 'border-color')
    }

    if (node === element || TEXT_TAGS.has(tag)) {
      pushTypography(style)
    }

    if (tag === 'IMG') {
      const img = node as HTMLImageElement
      const src = img.currentSrc || img.src
      const isTrackingPixel = img.naturalWidth > 0 && img.naturalWidth <= 1 && img.naturalHeight <= 1
      if (src && !isTrackingPixel) {
        pushAsset({
          type: 'image',
          url: unwrapFrameworkImageUrl(src),
          size: img.naturalWidth ? { width: img.naturalWidth, height: img.naturalHeight } : undefined,
          selector: getAssetSelector(img),
        })
      }
    } else if (tag === 'PICTURE') {
      node.querySelectorAll('source').forEach((source) => {
        const firstSrc = source.srcset?.split(',')[0]?.trim().split(' ')[0]
        if (firstSrc && !firstSrc.startsWith('data:')) {
          pushAsset({
            type: 'image',
            url: unwrapFrameworkImageUrl(firstSrc),
            selector: getAssetSelector(node),
          })
        }
      })
    } else if (tag === 'VIDEO') {
      const video = node as HTMLVideoElement
      const src = video.currentSrc || video.src || video.querySelector('source')?.src || ''
      if (src) {
        pushAsset({
          type: 'video',
          url: toAbsoluteUrl(src),
          size:
            video.videoWidth && video.videoHeight
              ? { width: video.videoWidth, height: video.videoHeight }
              : undefined,
          selector: getAssetSelector(video),
        })
      }
    } else if (tag === 'AUDIO') {
      const audio = node as HTMLAudioElement
      const src = audio.currentSrc || audio.src || audio.querySelector('source')?.src || ''
      if (src) {
        pushAsset({
          type: 'audio',
          url: toAbsoluteUrl(src),
          selector: getAssetSelector(audio),
        })
      }
    } else if (tag === 'SVG') {
      const svgContent = node.outerHTML
      if (svgContent.length <= 50000) {
        const normalized = svgContent
          .replace(/\s*(width|height)=["'][^"']*["']/gi, '')
          .replace(/\s+/g, ' ')
          .trim()
        if (!svgContentSet.has(normalized)) {
          svgContentSet.add(normalized)
          const svgRect = node.getBoundingClientRect()
          if (svgRect.width > 1 && svgRect.height > 1) {
            pushAsset({
              type: 'svg',
              url: `data:image/svg+xml;base64,${utf8ToBase64(svgContent)}`,
              size: { width: Math.round(svgRect.width), height: Math.round(svgRect.height) },
              content: svgContent,
              selector: getAssetSelector(node),
            })
          }
        }
      }
    }

    const bgImg = style.backgroundImage
    if (bgImg && bgImg !== 'none') {
      const urlMatch = bgImg.match(/url\(["']?([^"')]+)["']?\)/)
      if (urlMatch?.[1] && !urlMatch[1].startsWith('data:')) {
        const nRect = node.getBoundingClientRect()
        pushAsset({
          type: 'image',
          url: unwrapFrameworkImageUrl(urlMatch[1]),
          selector: nRect.width > 0 && nRect.height > 0 ? getAssetSelector(node) : undefined,
        })
      }
    }
  }

  return {
    tagName: element.tagName.toLowerCase(),
    id: element.id || '',
    className: typeof element.className === 'string' ? element.className : '',
    selector: generateSelector(element),
    inShadowDom: isInShadowDom(element) || undefined,
    frameworkInfo,
    domSnippet,
    dimensions: { width: Math.round(rect.width), height: Math.round(rect.height) },
    position: {
      x: Math.round(rect.left + window.scrollX),
      y: Math.round(rect.top + window.scrollY),
    },
    boxModel,
    computedStyles,
    tailwindClasses,
    textContent,
    colors: Array.from(colorMap.values()),
    contrast,
    typography: Array.from(typoMap.values()),
    assets,
    ancestors: getAncestors(element),
    children: getChildNodes(element),
    pageUrl: window.location.href,
    pageTitle: document.title,
    pageLanguage,
  }
}
