import type { BoxModelInfo } from '@/types'
import { parseColor } from './color'

const SPACING_SCALE: Record<number, string> = {
  0: '0',
  1: 'px',
  2: '0.5',
  4: '1',
  6: '1.5',
  8: '2',
  10: '2.5',
  12: '3',
  14: '3.5',
  16: '4',
  20: '5',
  24: '6',
  28: '7',
  32: '8',
  36: '9',
  40: '10',
  44: '11',
  48: '12',
  56: '14',
  64: '16',
  80: '20',
  96: '24',
  112: '28',
  128: '32',
}

function pxToSpacingToken(px: number): string {
  const rounded = Math.round(px)
  if (rounded in SPACING_SCALE) return SPACING_SCALE[rounded]
  return `[${rounded}px]`
}

function parseSinglePx(val?: string): number | null {
  if (!val) return null
  const match = val.trim().match(/^(-?\d+(?:\.\d+)?)px$/)
  return match ? parseFloat(match[1]) : null
}

function formatSpacingClasses(
  prefix: 'p' | 'm',
  box: { top: number; right: number; bottom: number; left: number }
): string[] {
  const t = Math.round(box.top)
  const r = Math.round(box.right)
  const b = Math.round(box.bottom)
  const l = Math.round(box.left)

  if (t === 0 && r === 0 && b === 0 && l === 0) return []
  if (t === r && r === b && b === l) {
    return [`${prefix}-${pxToSpacingToken(t)}`]
  }

  const out: string[] = []
  if (t === b && r === l) {
    if (r !== 0) out.push(`${prefix}x-${pxToSpacingToken(r)}`)
    if (t !== 0) out.push(`${prefix}y-${pxToSpacingToken(t)}`)
    return out
  }

  if (t !== 0) out.push(`${prefix}t-${pxToSpacingToken(t)}`)
  if (r !== 0) out.push(`${prefix}r-${pxToSpacingToken(r)}`)
  if (b !== 0) out.push(`${prefix}b-${pxToSpacingToken(b)}`)
  if (l !== 0) out.push(`${prefix}l-${pxToSpacingToken(l)}`)
  return out
}

const FONT_SIZE_MAP: Record<number, string> = {
  12: 'text-xs',
  14: 'text-sm',
  16: 'text-base',
  18: 'text-lg',
  20: 'text-xl',
  24: 'text-2xl',
  30: 'text-3xl',
  36: 'text-4xl',
  48: 'text-5xl',
  60: 'text-6xl',
}

const FONT_WEIGHT_MAP: Record<string, string> = {
  '100': 'font-thin',
  '200': 'font-extralight',
  '300': 'font-light',
  '400': 'font-normal',
  '500': 'font-medium',
  '600': 'font-semibold',
  '700': 'font-bold',
  '800': 'font-extrabold',
  '900': 'font-black',
}

const RADIUS_MAP: Record<number, string> = {
  2: 'rounded-xs',
  4: 'rounded-sm',
  6: 'rounded-md',
  8: 'rounded-lg',
  12: 'rounded-xl',
  16: 'rounded-2xl',
  24: 'rounded-3xl',
}

/**
 * 将计算样式与盒模型转换为可读的 Tailwind CSS 类名字符串
 */
export function stylesToTailwind(
  styles?: Record<string, string>,
  boxModel?: BoxModelInfo
): string {
  if (!styles) return ''
  const classes: string[] = []

  // Display & Layout
  const display = styles.display
  if (display === 'flex') classes.push('flex')
  else if (display === 'inline-flex') classes.push('inline-flex')
  else if (display === 'grid') classes.push('grid')
  else if (display === 'inline-grid') classes.push('inline-grid')
  else if (display === 'inline-block') classes.push('inline-block')
  else if (display === 'none') classes.push('hidden')

  // Position
  if (styles.position && styles.position !== 'static') {
    classes.push(styles.position)
  }

  // Flexbox helpers
  if (display === 'flex' || display === 'inline-flex') {
    if (styles['flex-direction'] === 'column') classes.push('flex-col')
    else if (styles['flex-direction'] === 'row-reverse') classes.push('flex-row-reverse')
    else if (styles['flex-direction'] === 'column-reverse') classes.push('flex-col-reverse')

    if (styles['flex-wrap'] === 'wrap') classes.push('flex-wrap')

    const justifyMap: Record<string, string> = {
      center: 'justify-center',
      'space-between': 'justify-between',
      'space-around': 'justify-around',
      'space-evenly': 'justify-evenly',
      'flex-end': 'justify-end',
      end: 'justify-end',
    }
    if (styles['justify-content'] && justifyMap[styles['justify-content']]) {
      classes.push(justifyMap[styles['justify-content']])
    }

    const alignMap: Record<string, string> = {
      center: 'items-center',
      'flex-start': 'items-start',
      start: 'items-start',
      'flex-end': 'items-end',
      end: 'items-end',
      baseline: 'items-baseline',
    }
    if (styles['align-items'] && alignMap[styles['align-items']]) {
      classes.push(alignMap[styles['align-items']])
    }
  }

  // Grid columns
  if (display === 'grid' || display === 'inline-grid') {
    const cols = styles['grid-template-columns']
    if (cols && cols !== 'none') {
      const count = cols.trim().split(/\s+/).length
      if (count > 0 && count <= 12) {
        classes.push(`grid-cols-${count}`)
      }
    }
  }

  // Gap
  const gapPx = parseSinglePx(styles.gap || styles['grid-gap'])
  if (gapPx && gapPx > 0) {
    classes.push(`gap-${pxToSpacingToken(gapPx)}`)
  }

  // Box Model Padding & Margin
  if (boxModel) {
    classes.push(...formatSpacingClasses('p', boxModel.padding))
    classes.push(...formatSpacingClasses('m', boxModel.margin))
  }

  // Border & Radius
  if (boxModel) {
    const { top, right, bottom, left } = boxModel.border
    if (top > 0 && top === right && right === bottom && bottom === left) {
      classes.push(top === 1 ? 'border' : `border-[${Math.round(top)}px]`)
    } else {
      if (top > 0) classes.push(top === 1 ? 'border-t' : `border-t-[${Math.round(top)}px]`)
      if (right > 0) classes.push(right === 1 ? 'border-r' : `border-r-[${Math.round(right)}px]`)
      if (bottom > 0) classes.push(bottom === 1 ? 'border-b' : `border-b-[${Math.round(bottom)}px]`)
      if (left > 0) classes.push(left === 1 ? 'border-l' : `border-l-[${Math.round(left)}px]`)
    }
  }

  const radiusStr = styles['border-radius']
  if (radiusStr && radiusStr !== '0px') {
    const radiusPx = parseSinglePx(radiusStr)
    if (radiusPx !== null) {
      if (radiusPx >= 999) {
        classes.push('rounded-full')
      } else if (Math.round(radiusPx) in RADIUS_MAP) {
        classes.push(RADIUS_MAP[Math.round(radiusPx)])
      } else if (radiusPx > 0) {
        classes.push(`rounded-[${Math.round(radiusPx)}px]`)
      }
    } else if (radiusStr === '50%') {
      classes.push('rounded-full')
    }
  }

  // Background color
  const bg = styles['background-color'] ? parseColor(styles['background-color']) : null
  if (bg) {
    classes.push(`bg-${bg.tailwind}`)
  }

  // Text color
  const fg = styles.color ? parseColor(styles.color) : null
  if (fg) {
    classes.push(`text-${fg.tailwind}`)
  }

  // Typography
  const fontSizePx = parseSinglePx(styles['font-size'])
  if (fontSizePx && fontSizePx > 0) {
    const rounded = Math.round(fontSizePx)
    classes.push(FONT_SIZE_MAP[rounded] || `text-[${rounded}px]`)
  }

  if (styles['font-weight'] && FONT_WEIGHT_MAP[styles['font-weight']] && styles['font-weight'] !== '400') {
    classes.push(FONT_WEIGHT_MAP[styles['font-weight']])
  }

  if (styles['text-align'] && ['center', 'right', 'justify'].includes(styles['text-align'])) {
    classes.push(`text-${styles['text-align']}`)
  }

  // Overflow
  if (styles.overflow && ['hidden', 'auto', 'scroll', 'clip'].includes(styles.overflow)) {
    classes.push(`overflow-${styles.overflow}`)
  }

  // Opacity
  if (styles.opacity && styles.opacity !== '1') {
    const pct = Math.round(parseFloat(styles.opacity) * 100)
    if (!Number.isNaN(pct) && pct < 100) {
      classes.push(`opacity-${pct}`)
    }
  }

  // Shadow
  if (styles['box-shadow'] && styles['box-shadow'] !== 'none') {
    classes.push('shadow')
  }

  // Z-index
  if (styles['z-index'] && styles['z-index'] !== 'auto') {
    const z = parseInt(styles['z-index'], 10)
    if (!Number.isNaN(z) && z !== 0) {
      classes.push([10, 20, 30, 40, 50].includes(z) ? `z-${z}` : `z-[${z}]`)
    }
  }

  return Array.from(new Set(classes)).join(' ')
}
