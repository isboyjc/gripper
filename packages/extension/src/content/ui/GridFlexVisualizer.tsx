import { useEffect, useState, useCallback, useRef } from 'react'

interface GridFlexVisualizerProps {
  isActive: boolean
}

interface LayoutInfo {
  id: number
  rect: DOMRect
  type: 'grid' | 'flex'
  gridRows?: number
  gridCols?: number
  gridRowLines?: number[]
  gridColLines?: number[]
  gridGap?: { row: number; column: number }
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse'
  flexGap?: number
  itemCount?: number
}

const COLORS = {
  grid: {
    border: '#a855f7',
    line: 'rgba(168, 85, 247, 0.45)',
    label: 'rgba(168, 85, 247, 0.95)',
    text: '#ffffff',
  },
  flex: {
    border: '#10b981',
    axis: 'rgba(16, 185, 129, 0.55)',
    label: 'rgba(16, 185, 129, 0.95)',
    text: '#ffffff',
  },
}

const IGNORE_TAGS = new Set(['script', 'style', 'meta', 'link', 'title', 'head', 'noscript', 'br'])

/**
 * 解析真实计算后的 Grid 轨道像素位置（支持不等宽轨道与 gap）
 */
function parseGridTrackOffsets(template: string, gap: number, padStart: number): number[] {
  if (!template || template === 'none') return []
  const sizes = template
    .trim()
    .split(/\s+/)
    .map((s) => parseFloat(s))
    .filter((n) => !Number.isNaN(n) && n >= 0)

  const lines: number[] = []
  let cursor = padStart
  for (let i = 0; i < sizes.length; i++) {
    lines.push(cursor)
    cursor += sizes[i]
    lines.push(cursor)
    if (i < sizes.length - 1) cursor += gap
  }
  return Array.from(new Set(lines.map((v) => Math.round(v))))
}

/**
 * Grid/Flexbox 可视化组件（单次 getComputedStyle + 视口裁剪 + 真实轨道像素绘制）
 */
export function GridFlexVisualizer({ isActive }: GridFlexVisualizerProps) {
  const [layouts, setLayouts] = useState<LayoutInfo[]>([])
  const updateTimeoutRef = useRef<number | null>(null)

  const collectLayouts = useCallback(() => {
    const allLayouts: LayoutInfo[] = []
    let idCounter = 0
    const vh = window.innerHeight
    const vw = window.innerWidth

    const allElements = document.querySelectorAll('*')
    for (const el of allElements) {
      if (allLayouts.length >= 100) break
      if (el.id === 'gripper-root' || el.closest('#gripper-root')) continue

      const tagName = el.tagName.toLowerCase()
      if (IGNORE_TAGS.has(tagName) || el.hasAttribute('hidden')) continue

      const rect = el.getBoundingClientRect()
      if (rect.width < 20 || rect.height < 20) continue
      if (rect.bottom < -80 || rect.top > vh + 80 || rect.right < -80 || rect.left > vw + 80) {
        continue
      }

      // 单次 getComputedStyle，避免每节点重复查询 3~4 次
      const style = window.getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.1) {
        continue
      }

      if (style.display === 'grid' || style.display === 'inline-grid') {
        const rowGap = parseFloat(style.rowGap) || 0
        const columnGap = parseFloat(style.columnGap) || 0
        const padTop = parseFloat(style.paddingTop) || 0
        const padLeft = parseFloat(style.paddingLeft) || 0
        const rows = style.gridTemplateRows && style.gridTemplateRows !== 'none'
          ? style.gridTemplateRows.trim().split(/\s+/).length
          : 0
        const cols = style.gridTemplateColumns && style.gridTemplateColumns !== 'none'
          ? style.gridTemplateColumns.trim().split(/\s+/).length
          : 0

        allLayouts.push({
          id: idCounter++,
          rect,
          type: 'grid',
          gridRows: rows,
          gridCols: cols,
          gridRowLines: parseGridTrackOffsets(style.gridTemplateRows, rowGap, padTop),
          gridColLines: parseGridTrackOffsets(style.gridTemplateColumns, columnGap, padLeft),
          gridGap: { row: rowGap, column: columnGap },
        })
      } else if (style.display === 'flex' || style.display === 'inline-flex') {
        const gap = parseFloat(style.gap) || parseFloat(style.columnGap) || parseFloat(style.rowGap) || 0
        allLayouts.push({
          id: idCounter++,
          rect,
          type: 'flex',
          flexDirection: style.flexDirection as LayoutInfo['flexDirection'],
          flexGap: gap,
          itemCount: el.children.length,
        })
      }
    }

    setLayouts(allLayouts)
  }, [])

  useEffect(() => {
    if (!isActive) return
    const raf = window.requestAnimationFrame(() => collectLayouts())

    const debouncedUpdate = () => {
      if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current)
      updateTimeoutRef.current = window.setTimeout(collectLayouts, 120)
    }

    const observer = new MutationObserver(() => {
      if (updateTimeoutRef.current) clearTimeout(updateTimeoutRef.current)
      updateTimeoutRef.current = window.setTimeout(collectLayouts, 300)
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
  }, [isActive, collectLayouts])

  if (!isActive || layouts.length === 0) return null

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2147483640 }}>
      {layouts.map((layout) => {
        const isGrid = layout.type === 'grid'
        const colors = isGrid ? COLORS.grid : COLORS.flex

        return (
          <div key={`layout-${layout.id}`}>
            <div
              style={{
                position: 'fixed',
                top: layout.rect.top,
                left: layout.rect.left,
                width: layout.rect.width,
                height: layout.rect.height,
                border: `1.5px solid ${colors.border}`,
                pointerEvents: 'none',
                boxSizing: 'border-box',
              }}
            />

            {/* 真实计算像素 Grid 轨道线 */}
            {isGrid && layout.gridRowLines && layout.gridRowLines.map((offset, i) => (
              <div
                key={`grid-row-${layout.id}-${i}`}
                style={{
                  position: 'fixed',
                  top: layout.rect.top + offset,
                  left: layout.rect.left,
                  width: layout.rect.width,
                  height: 0,
                  borderTop: `1px dashed ${COLORS.grid.line}`,
                  pointerEvents: 'none',
                  zIndex: 2147483641,
                }}
              />
            ))}

            {isGrid && layout.gridColLines && layout.gridColLines.map((offset, i) => (
              <div
                key={`grid-col-${layout.id}-${i}`}
                style={{
                  position: 'fixed',
                  top: layout.rect.top,
                  left: layout.rect.left + offset,
                  width: 0,
                  height: layout.rect.height,
                  borderLeft: `1px dashed ${COLORS.grid.line}`,
                  pointerEvents: 'none',
                  zIndex: 2147483641,
                }}
              />
            ))}

            {/* Flex 主轴指示线 */}
            {!isGrid && layout.flexDirection && (
              <>
                {(layout.flexDirection === 'row' || layout.flexDirection === 'row-reverse') && (
                  <div
                    style={{
                      position: 'fixed',
                      top: layout.rect.top + layout.rect.height / 2,
                      left: layout.rect.left + 8,
                      width: Math.max(0, layout.rect.width - 16),
                      height: 0,
                      borderTop: `1.5px solid ${COLORS.flex.axis}`,
                      pointerEvents: 'none',
                      zIndex: 2147483641,
                    }}
                  />
                )}
                {(layout.flexDirection === 'column' || layout.flexDirection === 'column-reverse') && (
                  <div
                    style={{
                      position: 'fixed',
                      top: layout.rect.top + 8,
                      left: layout.rect.left + layout.rect.width / 2,
                      width: 0,
                      height: Math.max(0, layout.rect.height - 16),
                      borderLeft: `1.5px solid ${COLORS.flex.axis}`,
                      pointerEvents: 'none',
                      zIndex: 2147483641,
                    }}
                  />
                )}
              </>
            )}

            <div
              style={{
                position: 'fixed',
                top: Math.max(2, layout.rect.top - 17),
                left: Math.max(2, layout.rect.left),
                padding: '1px 5px',
                backgroundColor: colors.label,
                color: colors.text,
                fontSize: '9.5px',
                fontFamily: 'ui-monospace, monospace',
                fontWeight: 600,
                lineHeight: '1.4',
                whiteSpace: 'nowrap',
                borderRadius: '2px',
                zIndex: 2147483642,
              }}
            >
              {isGrid
                ? `Grid ${layout.gridRows}×${layout.gridCols}${layout.gridGap && (layout.gridGap.row > 0 || layout.gridGap.column > 0) ? ` gap:${layout.gridGap.row}/${layout.gridGap.column}` : ''}`
                : `Flex ${layout.flexDirection}${layout.flexGap ? ` gap:${layout.flexGap}` : ''} (${layout.itemCount})`}
            </div>
          </div>
        )
      })}
    </div>
  )
}
