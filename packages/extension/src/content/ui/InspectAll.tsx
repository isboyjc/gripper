import { useEffect, useState, useCallback, useMemo, useRef } from 'react'

interface InspectAllProps {
  isActive: boolean
}

interface ElementInfo {
  id: number
  element: Element
  rect: DOMRect
  tagName: string
  className: string
  width: number
  height: number
  parentId: number | null
}

interface GapInfo {
  x1: number
  y1: number
  x2: number
  y2: number
  value: number
  orientation: 'h' | 'v'
  type: 'sibling' | 'parent-child'
}

interface LabelPosition {
  x: number
  y: number
  width: number
  height: number
}

const COLORS = {
  border: '#3b82f6',
  labelBg: 'rgba(59, 130, 246, 0.9)',
  labelText: '#ffffff',
  gapText: '#dc2626',
  gapLine: 'rgba(220, 38, 38, 0.5)',
  parentChildLine: 'rgba(34, 197, 94, 0.5)',
  parentChildText: '#16a34a',
}

const IGNORE_TAGS = new Set(['script', 'style', 'meta', 'link', 'title', 'head', 'noscript', 'br'])

function isOverlapping(a: LabelPosition, b: LabelPosition, padding = 2): boolean {
  return !(
    a.x + a.width + padding < b.x ||
    b.x + b.width + padding < a.x ||
    a.y + a.height + padding < b.y ||
    b.y + b.height + padding < a.y
  )
}

function calculateGaps(elements: ElementInfo[], usedPositions: LabelPosition[]): GapInfo[] {
  const gaps: GapInfo[] = []
  const processed = new Set<string>()

  const byTop = [...elements].sort((a, b) => a.rect.top - b.rect.top)
  for (let i = 0; i < byTop.length; i++) {
    for (let j = i + 1; j < byTop.length && j < i + 3; j++) {
      const a = byTop[i]
      const b = byTop[j]
      const hOverlap = Math.max(0, Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left))
      if (hOverlap < 15) continue
      const gap = b.rect.top - a.rect.bottom
      if (gap > 2 && gap < 80) {
        const key = `v-${a.id}-${b.id}`
        if (!processed.has(key)) {
          processed.add(key)
          const midX = Math.max(a.rect.left, b.rect.left) + hOverlap / 2
          const labelPos: LabelPosition = { x: midX - 10, y: a.rect.bottom + gap / 2 - 6, width: 20, height: 12 }
          if (!usedPositions.some((p) => isOverlapping(p, labelPos))) {
            usedPositions.push(labelPos)
            gaps.push({ x1: midX, y1: a.rect.bottom, x2: midX, y2: b.rect.top, value: Math.round(gap), orientation: 'v', type: 'sibling' })
          }
        }
        break
      }
    }
  }

  const byLeft = [...elements].sort((a, b) => a.rect.left - b.rect.left)
  for (let i = 0; i < byLeft.length; i++) {
    for (let j = i + 1; j < byLeft.length && j < i + 3; j++) {
      const a = byLeft[i]
      const b = byLeft[j]
      const vOverlap = Math.max(0, Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top))
      if (vOverlap < 15) continue
      const gap = b.rect.left - a.rect.right
      if (gap > 2 && gap < 80) {
        const key = `h-${a.id}-${b.id}`
        if (!processed.has(key)) {
          processed.add(key)
          const midY = Math.max(a.rect.top, b.rect.top) + vOverlap / 2
          const labelPos: LabelPosition = { x: a.rect.right + gap / 2 - 10, y: midY - 6, width: 20, height: 12 }
          if (!usedPositions.some((p) => isOverlapping(p, labelPos))) {
            usedPositions.push(labelPos)
            gaps.push({ x1: a.rect.right, y1: midY, x2: b.rect.left, y2: midY, value: Math.round(gap), orientation: 'h', type: 'sibling' })
          }
        }
        break
      }
    }
  }

  elements.forEach((parent) => {
    const children = elements.filter((c) => c.parentId === parent.id)
    if (children.length === 0) return

    children.forEach((child) => {
      const topGap = child.rect.top - parent.rect.top
      if (topGap > 4 && topGap < 60) {
        const key = `pc-top-${parent.id}-${child.id}`
        if (!processed.has(key)) {
          processed.add(key)
          const midX = child.rect.left + child.rect.width / 2
          const labelPos: LabelPosition = { x: midX - 10, y: parent.rect.top + topGap / 2 - 6, width: 20, height: 12 }
          if (!usedPositions.some((p) => isOverlapping(p, labelPos))) {
            usedPositions.push(labelPos)
            gaps.push({ x1: midX, y1: parent.rect.top, x2: midX, y2: child.rect.top, value: Math.round(topGap), orientation: 'v', type: 'parent-child' })
          }
        }
      }

      const leftGap = child.rect.left - parent.rect.left
      if (leftGap > 4 && leftGap < 60) {
        const key = `pc-left-${parent.id}-${child.id}`
        if (!processed.has(key)) {
          processed.add(key)
          const midY = child.rect.top + child.rect.height / 2
          const labelPos: LabelPosition = { x: parent.rect.left + leftGap / 2 - 10, y: midY - 6, width: 20, height: 12 }
          if (!usedPositions.some((p) => isOverlapping(p, labelPos))) {
            usedPositions.push(labelPos)
            gaps.push({ x1: parent.rect.left, y1: midY, x2: child.rect.left, y2: midY, value: Math.round(leftGap), orientation: 'h', type: 'parent-child' })
          }
        }
      }
    })
  })

  return gaps.slice(0, 50)
}

/**
 * 全量审查组件（视口裁剪 + rAF 优化，避免大型页面掉帧）
 */
export function InspectAll({ isActive }: InspectAllProps) {
  const [elements, setElements] = useState<ElementInfo[]>([])
  const updateTimeoutRef = useRef<number | null>(null)

  const collectElements = useCallback(() => {
    const allElements: ElementInfo[] = []
    const elementMap = new Map<Element, number>()
    let idCounter = 0

    const vh = window.innerHeight
    const vw = window.innerWidth
    const nodeList = document.querySelectorAll('*')

    for (const el of nodeList) {
      if (allElements.length >= 200) break
      if (el.id === 'gripper-root' || el.closest('#gripper-root')) continue

      const tagName = el.tagName.toLowerCase()
      if (IGNORE_TAGS.has(tagName) || el.hasAttribute('hidden')) continue

      const rect = el.getBoundingClientRect()
      if (rect.width < 12 || rect.height < 12) continue
      // 视口裁剪：仅分析当前视口附近元素，极大减少大型页面重排开销
      if (rect.bottom < -80 || rect.top > vh + 80 || rect.right < -80 || rect.left > vw + 80) {
        continue
      }

      const style = window.getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.1) {
        continue
      }

      const id = idCounter++
      elementMap.set(el, id)
      const className = typeof el.className === 'string' ? el.className.split(' ')[0] || '' : ''

      allElements.push({
        id,
        element: el,
        rect,
        tagName,
        className,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        parentId: null,
      })
    }

    allElements.forEach((info) => {
      let parent = info.element.parentElement
      while (parent && parent !== document.body) {
        if (elementMap.has(parent)) {
          info.parentId = elementMap.get(parent)!
          break
        }
        parent = parent.parentElement
      }
    })

    setElements(allElements)
  }, [])

  useEffect(() => {
    if (!isActive) return
    const raf = window.requestAnimationFrame(() => collectElements())

    const debouncedUpdate = () => {
      if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current)
      updateTimeoutRef.current = window.setTimeout(collectElements, 120)
    }

    const observer = new MutationObserver(() => {
      if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current)
      updateTimeoutRef.current = window.setTimeout(collectElements, 300)
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style'],
    })

    window.addEventListener('scroll', debouncedUpdate, true)
    window.addEventListener('resize', debouncedUpdate)

    return () => {
      window.cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('scroll', debouncedUpdate, true)
      window.removeEventListener('resize', debouncedUpdate)
      if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current)
    }
  }, [isActive, collectElements])

  const { elementLabels, gaps } = useMemo(() => {
    const usedPositions: LabelPosition[] = []
    const elementLabels: Array<{ info: ElementInfo; pos: LabelPosition }> = []

    elements.forEach((info) => {
      const labelWidth = Math.min((info.tagName.length + info.className.length) * 5.5 + 45, 130)
      const pos: LabelPosition = {
        x: info.rect.left + 2,
        y: info.rect.top + 2,
        width: labelWidth,
        height: 14,
      }
      if (!usedPositions.some((p) => isOverlapping(p, pos))) {
        usedPositions.push(pos)
        elementLabels.push({ info, pos })
      }
    })

    return { elementLabels, gaps: calculateGaps(elements, usedPositions) }
  }, [elements])

  if (!isActive || elements.length === 0) return null

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2147483640 }}>
      {elements.map((info) => (
        <div
          key={`border-${info.id}`}
          style={{
            position: 'fixed',
            top: info.rect.top,
            left: info.rect.left,
            width: info.rect.width,
            height: info.rect.height,
            border: `1px solid ${COLORS.border}`,
            pointerEvents: 'none',
            boxSizing: 'border-box',
          }}
        />
      ))}

      {elementLabels.map(({ info, pos }) => (
        <div
          key={`label-${info.id}`}
          style={{
            position: 'fixed',
            top: pos.y,
            left: pos.x,
            padding: '1px 3px',
            backgroundColor: COLORS.labelBg,
            color: COLORS.labelText,
            fontSize: '8px',
            fontFamily: 'ui-monospace, monospace',
            fontWeight: 500,
            lineHeight: '1.4',
            whiteSpace: 'nowrap',
            maxWidth: '130px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            borderRadius: '2px',
            zIndex: 2147483642,
          }}
        >
          {info.tagName} {info.width}×{info.height}
        </div>
      ))}

      {gaps.map((gap, i) => {
        const isH = gap.orientation === 'h'
        const midX = isH ? (gap.x1 + gap.x2) / 2 : gap.x1
        const midY = isH ? gap.y1 : (gap.y1 + gap.y2) / 2
        const isParentChild = gap.type === 'parent-child'
        const lineColor = isParentChild ? COLORS.parentChildLine : COLORS.gapLine
        const textColor = isParentChild ? COLORS.parentChildText : COLORS.gapText

        return (
          <div key={`gap-${i}`}>
            <div
              style={{
                position: 'fixed',
                top: isH ? gap.y1 : Math.min(gap.y1, gap.y2),
                left: isH ? Math.min(gap.x1, gap.x2) : gap.x1,
                width: isH ? Math.abs(gap.x2 - gap.x1) : 0,
                height: isH ? 0 : Math.abs(gap.y2 - gap.y1),
                borderTop: isH ? `1px dashed ${lineColor}` : 'none',
                borderLeft: !isH ? `1px dashed ${lineColor}` : 'none',
                pointerEvents: 'none',
                zIndex: 2147483641,
              }}
            />
            <span
              style={{
                position: 'fixed',
                top: midY - 5,
                left: midX - 8,
                color: textColor,
                fontSize: '9px',
                fontFamily: 'ui-monospace, monospace',
                fontWeight: 600,
                pointerEvents: 'none',
                zIndex: 2147483642,
                backgroundColor: 'rgba(255,255,255,0.85)',
                padding: '0 2px',
                borderRadius: '2px',
              }}
            >
              {gap.value}
            </span>
          </div>
        )
      })}
    </div>
  )
}
