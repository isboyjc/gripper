import { colord } from 'colord'
import type { ColorFormat, ColorInfo, ContrastInfo } from '@/types'

/**
 * Tailwind v4 代表性色板（用于最近色阶匹配）
 */
const TAILWIND_PALETTE: Array<{ name: string; r: number; g: number; b: number }> = [
  { name: 'white', r: 255, g: 255, b: 255 },
  { name: 'black', r: 0, g: 0, b: 0 },
  { name: 'zinc-50', r: 250, g: 250, b: 250 },
  { name: 'zinc-100', r: 244, g: 244, b: 245 },
  { name: 'zinc-200', r: 228, g: 228, b: 231 },
  { name: 'zinc-300', r: 212, g: 212, b: 216 },
  { name: 'zinc-400', r: 161, g: 161, b: 170 },
  { name: 'zinc-500', r: 113, g: 113, b: 122 },
  { name: 'zinc-600', r: 82, g: 82, b: 91 },
  { name: 'zinc-700', r: 63, g: 63, b: 70 },
  { name: 'zinc-800', r: 39, g: 39, b: 42 },
  { name: 'zinc-900', r: 24, g: 24, b: 27 },
  { name: 'zinc-950', r: 9, g: 9, b: 11 },
  { name: 'slate-100', r: 241, g: 245, b: 249 },
  { name: 'slate-300', r: 203, g: 213, b: 225 },
  { name: 'slate-500', r: 100, g: 116, b: 139 },
  { name: 'slate-700', r: 51, g: 65, b: 85 },
  { name: 'slate-900', r: 15, g: 23, b: 42 },
  { name: 'red-400', r: 248, g: 113, b: 113 },
  { name: 'red-500', r: 239, g: 68, b: 68 },
  { name: 'red-600', r: 220, g: 38, b: 38 },
  { name: 'rose-500', r: 244, g: 63, b: 94 },
  { name: 'orange-500', r: 249, g: 115, b: 22 },
  { name: 'amber-400', r: 251, g: 191, b: 36 },
  { name: 'amber-500', r: 245, g: 158, b: 11 },
  { name: 'yellow-400', r: 250, g: 204, b: 21 },
  { name: 'yellow-500', r: 234, g: 179, b: 8 },
  { name: 'green-500', r: 34, g: 197, b: 94 },
  { name: 'green-600', r: 22, g: 163, b: 74 },
  { name: 'emerald-500', r: 16, g: 185, b: 129 },
  { name: 'teal-500', r: 20, g: 184, b: 166 },
  { name: 'cyan-500', r: 6, g: 182, b: 212 },
  { name: 'sky-500', r: 14, g: 165, b: 233 },
  { name: 'blue-400', r: 96, g: 165, b: 250 },
  { name: 'blue-500', r: 59, g: 130, b: 246 },
  { name: 'blue-600', r: 37, g: 99, b: 235 },
  { name: 'indigo-500', r: 99, g: 102, b: 241 },
  { name: 'violet-500', r: 139, g: 92, b: 246 },
  { name: 'purple-500', r: 168, g: 85, b: 247 },
  { name: 'pink-500', r: 236, g: 72, b: 153 },
]

function srgbToLinear(c: number): number {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

/**
 * 将 sRGB 转换为 CSS Color 4 OKLCH 字符串
 */
export function rgbToOklch(r: number, g: number, b: number, alpha = 1): string {
  const lr = srgbToLinear(r)
  const lg = srgbToLinear(g)
  const lb = srgbToLinear(b)

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)

  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
  const bLab = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s

  const C = Math.sqrt(a * a + bLab * bLab)
  let H = (Math.atan2(bLab, a) * 180) / Math.PI
  if (H < 0) H += 360

  const lPct = (Math.max(0, Math.min(1, L)) * 100).toFixed(1)
  const cVal = C < 0.0005 ? '0' : C.toFixed(3)
  const hVal = C < 0.0005 ? '0' : Math.round(H).toString()

  if (alpha < 1) {
    return `oklch(${lPct}% ${cVal} ${hVal} / ${Math.round(alpha * 100)}%)`
  }
  return `oklch(${lPct}% ${cVal} ${hVal})`
}

/**
 * 匹配最近的 Tailwind 色阶名称（距离阈值内返回 token，否则返回任意值）
 */
export function rgbToNearestTailwind(r: number, g: number, b: number, hex: string, alpha = 1): string {
  let best = TAILWIND_PALETTE[0]
  let bestDist = Infinity

  for (const item of TAILWIND_PALETTE) {
    const dr = r - item.r
    const dg = g - item.g
    const db = b - item.b
    const dist = dr * dr + dg * dg + db * db
    if (dist < bestDist) {
      bestDist = dist
      best = item
    }
  }

  const alphaSuffix = alpha < 1 ? `/${Math.round(alpha * 100)}` : ''
  // Euclidean RGB distance <= 22 gives a clean perceptual match
  if (Math.sqrt(bestDist) <= 22) {
    return `${best.name}${alphaSuffix}`
  }
  return `[${hex.toUpperCase()}]`
}

/**
 * 规范化现代 CSS 颜色字符串以便 colord 解析
 * 支持: rgb(255 0 0 / 0.5), rgba(...), #hex, hsl(...)
 */
function normalizeCssColor(input: string): string {
  const trimmed = input.trim()
  // 处理 CSS Color 4 空格分隔语法: rgb(r g b / a)
  const modernRgb = trimmed.match(/^rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.%]+))?\s*\)$/i)
  if (modernRgb) {
    const r = Math.round(parseFloat(modernRgb[1]))
    const g = Math.round(parseFloat(modernRgb[2]))
    const b = Math.round(parseFloat(modernRgb[3]))
    const rawA = modernRgb[4]
    const a = rawA
      ? rawA.endsWith('%')
        ? parseFloat(rawA) / 100
        : parseFloat(rawA)
      : 1
    return `rgba(${r}, ${g}, ${b}, ${a})`
  }
  return trimmed
}

export interface ParsedColor {
  hex: string
  rgb: string
  hsl: string
  oklch: string
  tailwind: string
  alpha: number
  isTransparent: boolean
  r: number
  g: number
  b: number
}

/**
 * 解析任意 CSS 颜色，保留透明度并输出全部格式
 */
export function parseColor(input: string): ParsedColor | null {
  if (!input || input === 'transparent' || input === 'none') return null
  const normalized = normalizeCssColor(input)
  const parsed = colord(normalized)
  if (!parsed.isValid()) return null

  const { r, g, b, a } = parsed.toRgb()
  if (a === 0) return null

  const hex = parsed.toHex().toUpperCase()
  const rgb = parsed.toRgbString()
  const hsl = parsed.toHslString()
  const oklch = rgbToOklch(r, g, b, a)
  const tailwind = rgbToNearestTailwind(r, g, b, hex, a)

  return {
    hex,
    rgb,
    hsl,
    oklch,
    tailwind,
    alpha: a,
    isTransparent: a === 0,
    r,
    g,
    b,
  }
}

/**
 * WCAG 2.1 相对亮度计算
 */
function relativeLuminance(r: number, g: number, b: number): number {
  const R = srgbToLinear(r)
  const G = srgbToLinear(g)
  const B = srgbToLinear(b)
  return 0.2126 * R + 0.7152 * G + 0.0722 * B
}

/**
 * 计算前景色与背景色的 WCAG 2.1 对比度
 */
export function getContrastRatio(foreground: string, background: string): ContrastInfo | null {
  const fg = parseColor(foreground)
  const bg = parseColor(background)
  if (!fg || !bg) return null

  // 若前景色含透明通道，先与背景色进行 alpha 混合
  const alpha = fg.alpha
  const blendedR = Math.round(fg.r * alpha + bg.r * (1 - alpha))
  const blendedG = Math.round(fg.g * alpha + bg.g * (1 - alpha))
  const blendedB = Math.round(fg.b * alpha + bg.b * (1 - alpha))

  const lum1 = relativeLuminance(blendedR, blendedG, blendedB)
  const lum2 = relativeLuminance(bg.r, bg.g, bg.b)

  const lighter = Math.max(lum1, lum2)
  const darker = Math.min(lum1, lum2)
  const ratio = Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2))

  const aaa = ratio >= 7
  const aa = ratio >= 4.5
  const aaLarge = ratio >= 3

  const level: ContrastInfo['level'] = aaa
    ? 'AAA'
    : aa
      ? 'AA'
      : aaLarge
        ? 'AA Large'
        : 'Fail'

  return {
    ratio,
    aa,
    aaLarge,
    aaa,
    level,
    foreground: fg.hex,
    background: bg.hex,
  }
}

/**
 * 按指定格式输出颜色字符串
 */
export function formatColorValue(color: Pick<ColorInfo, 'hex' | 'rgb' | 'hsl' | 'oklch' | 'tailwind'>, format: ColorFormat): string {
  switch (format) {
    case 'RGB/RGBA':
      return color.rgb
    case 'HSL/HSLA':
      return color.hsl
    case 'OKLCH':
      return color.oklch || color.hex
    case 'Tailwind':
      return color.tailwind || color.hex
    case 'HEX/HEXA':
    default:
      return color.hex
  }
}
