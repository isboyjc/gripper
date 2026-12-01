import { useEffect, useRef, useState, useCallback } from 'react'
import { Trash2 } from 'lucide-react'
import type { GuideLine } from '@/types'
import type { I18nMessages } from '@/i18n'

interface RulerGuidesProps {
  isActive: boolean
  theme: 'light' | 'dark'
  selectedElement?: Element | null
  t: I18nMessages['ruler']
}

const RULER_SIZE = 20

function drawRuler(
  canvas: HTMLCanvasElement,
  orientation: 'horizontal' | 'vertical',
  length: number,
  cursorPos: number | null,
  isDark: boolean
) {
  const dpr = window.devicePixelRatio || 1
  const width = orientation === 'horizontal' ? length : RULER_SIZE
  const height = orientation === 'horizontal' ? RULER_SIZE : length

  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.save()
  ctx.scale(dpr, dpr)

  // 背景与底边线
  ctx.fillStyle = isDark ? 'rgba(20, 20, 24, 0.94)' : 'rgba(250, 250, 250, 0.96)'
  ctx.fillRect(0, 0, width, height)

  const borderColor = isDark ? 'rgba(63, 63, 70, 0.85)' : 'rgba(212, 212, 216, 0.95)'
  const tickColor = isDark ? '#71717a' : '#a1a1aa'
  const labelColor = isDark ? '#a1a1aa' : '#52525b'

  ctx.strokeStyle = borderColor
  ctx.lineWidth = 1
  ctx.beginPath()
  if (orientation === 'horizontal') {
    ctx.moveTo(0, height - 0.5)
    ctx.lineTo(width, height - 0.5)
  } else {
    ctx.moveTo(width - 0.5, 0)
    ctx.lineTo(width - 0.5, height)
  }
  ctx.stroke()

  ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillStyle = labelColor
  ctx.strokeStyle = tickColor

  for (let px = 0; px <= length; px += 10) {
    const isMajor = px % 100 === 0
    const isMid = px % 50 === 0
    const tickLen = isMajor ? 10 : isMid ? 6 : 3.5

    ctx.beginPath()
    if (orientation === 'horizontal') {
      const x = px + 0.5
      ctx.moveTo(x, height)
      ctx.lineTo(x, height - tickLen)
      if (isMajor && px > 0) {
        ctx.fillText(String(px), px + 3, 9)
      }
    } else {
      const y = px + 0.5
      ctx.moveTo(width, y)
      ctx.lineTo(width - tickLen, y)
      if (isMajor && px > 0) {
        ctx.save()
        ctx.translate(9, px + 3)
        ctx.rotate(-Math.PI / 2)
        ctx.textAlign = 'right'
        ctx.fillText(String(px), 0, 0)
        ctx.restore()
      }
    }
    ctx.stroke()
  }

  // 实时光标位置蓝色刻度线
  if (cursorPos !== null && cursorPos >= 0 && cursorPos <= length) {
    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    if (orientation === 'horizontal') {
      ctx.moveTo(cursorPos, 0)
      ctx.lineTo(cursorPos, height)
    } else {
      ctx.moveTo(0, cursorPos)
      ctx.lineTo(width, cursorPos)
    }
    ctx.stroke()
  }

  ctx.restore()
}

/**
 * Figma 风格像素标尺与自由拖拽参考线
 * - 从顶部标尺向下拖出水平参考线，从左侧标尺向右拖出垂直参考线
 * - 按住 Shift 自动按 8px 栅格吸附；靠近当前选中元素边缘自动 4px 磁吸
 * - 相邻同向参考线自动显示实时间距标尺；双击或拖回标尺删除单条参考线
 */
export function RulerGuides({ isActive, theme, selectedElement, t }: RulerGuidesProps) {
  const [guides, setGuides] = useState<GuideLine[]>([])
  const [activeGuideId, setActiveGuideId] = useState<string | null>(null)
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }))

  const topCanvasRef = useRef<HTMLCanvasElement>(null)
  const leftCanvasRef = useRef<HTMLCanvasElement>(null)
  const cursorRef = useRef<{ x: number | null; y: number | null }>({ x: null, y: null })
  const viewportRef = useRef(viewport)
  const isDarkRef = useRef(theme === 'dark')
  const drawRafRef = useRef<number | null>(null)
  const dragCleanupRef = useRef<(() => void) | null>(null)

  const isDark = theme === 'dark'

  useEffect(() => {
    viewportRef.current = viewport
    isDarkRef.current = isDark
  }, [viewport, isDark])

  const redrawCanvases = useCallback(() => {
    const vp = viewportRef.current
    const dark = isDarkRef.current
    if (topCanvasRef.current) {
      drawRuler(topCanvasRef.current, 'horizontal', vp.w, cursorRef.current.x, dark)
    }
    if (leftCanvasRef.current) {
      drawRuler(leftCanvasRef.current, 'vertical', vp.h, cursorRef.current.y, dark)
    }
  }, [])

  // 鼠标移动直接 rAF 重绘标尺 Canvas，零 React 重渲染（60-120fps 零卡顿）
  useEffect(() => {
    if (!isActive) return
    const scheduleDraw = () => {
      if (drawRafRef.current !== null) return
      drawRafRef.current = window.requestAnimationFrame(() => {
        drawRafRef.current = null
        redrawCanvases()
      })
    }

    const onResize = () => {
      const next = { w: window.innerWidth, h: window.innerHeight }
      viewportRef.current = next
      setViewport(next)
      scheduleDraw()
    }
    const onMove = (e: MouseEvent) => {
      cursorRef.current = { x: e.clientX, y: e.clientY }
      scheduleDraw()
    }
    const onLeave = () => {
      cursorRef.current = { x: null, y: null }
      scheduleDraw()
    }

    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
      if (drawRafRef.current !== null) {
        window.cancelAnimationFrame(drawRafRef.current)
        drawRafRef.current = null
      }
      dragCleanupRef.current?.()
      dragCleanupRef.current = null
    }
  }, [isActive, redrawCanvases])

  // 初始挂载、窗口缩放或主题切换时立即同步重绘
  useEffect(() => {
    if (!isActive) return
    redrawCanvases()
  }, [isActive, viewport.w, viewport.h, isDark, redrawCanvases])

  const snapPosition = useCallback(
    (axis: 'x' | 'y', raw: number, shiftKey: boolean): number => {
      let pos = Math.round(raw)
      if (shiftKey) {
        return Math.round(pos / 8) * 8
      }
      // 磁吸当前选中元素的边缘与中轴
      if (selectedElement) {
        const rect = selectedElement.getBoundingClientRect()
        const targets =
          axis === 'x'
            ? [rect.left, rect.left + rect.width / 2, rect.right]
            : [rect.top, rect.top + rect.height / 2, rect.bottom]
        for (const target of targets) {
          if (Math.abs(pos - target) <= 4) {
            pos = Math.round(target)
            break
          }
        }
      }
      return pos
    },
    [selectedElement]
  )

  const startDraggingGuide = useCallback(
    (guideId: string, axis: 'x' | 'y', initialPos: number) => {
      dragCleanupRef.current?.()
      setActiveGuideId(guideId)

      const onMove = (ev: PointerEvent) => {
        const raw = axis === 'x' ? ev.clientX : ev.clientY
        const nextPos = snapPosition(axis, raw, ev.shiftKey)
        setGuides((prev) =>
          prev.map((g) => (g.id === guideId ? { ...g, position: nextPos } : g))
        )
      }

      const cleanup = () => {
        setActiveGuideId(null)
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onCancel)
        if (dragCleanupRef.current === cleanup) dragCleanupRef.current = null
      }

      const onUp = (ev: PointerEvent) => {
        const raw = axis === 'x' ? ev.clientX : ev.clientY
        // 拖回标尺区域自动删除
        if (raw < RULER_SIZE) {
          setGuides((prev) => prev.filter((g) => g.id !== guideId))
        }
        cleanup()
      }

      const onCancel = () => cleanup()

      setGuides((prev) => {
        if (prev.some((g) => g.id === guideId)) return prev
        return [...prev, { id: guideId, axis, position: initialPos }]
      })

      dragCleanupRef.current = cleanup
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onCancel)
    },
    [snapPosition]
  )

  const handleRulerPointerDown = (axis: 'x' | 'y', e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const raw = axis === 'x' ? e.clientX : e.clientY
    const id = `guide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    startDraggingGuide(id, axis, Math.max(RULER_SIZE, Math.round(raw)))
  }

  if (!isActive) return null

  const xGuides = guides.filter((g) => g.axis === 'x').sort((a, b) => a.position - b.position)
  const yGuides = guides.filter((g) => g.axis === 'y').sort((a, b) => a.position - b.position)

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 2147483645 }}>
      {/* 顶部水平标尺（向下拖出水平参考线） */}
      <canvas
        ref={topCanvasRef}
        title={t.dragHint}
        onPointerDown={(e) => handleRulerPointerDown('y', e)}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: `${viewport.w}px`,
          height: `${RULER_SIZE}px`,
          cursor: 'ns-resize',
          pointerEvents: 'auto',
          zIndex: 3,
        }}
      />

      {/* 左侧垂直标尺（向右拖出垂直参考线） */}
      <canvas
        ref={leftCanvasRef}
        title={t.dragHint}
        onPointerDown={(e) => handleRulerPointerDown('x', e)}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: `${RULER_SIZE}px`,
          height: `${viewport.h}px`,
          cursor: 'ew-resize',
          pointerEvents: 'auto',
          zIndex: 3,
        }}
      />

      {/* 左上角交汇格：显示 px 或参考线计数 + 一键清空 */}
      <button
        type="button"
        onClick={() => setGuides([])}
        title={guides.length > 0 ? `${t.clearGuides} (${guides.length})` : t.dragHint}
        aria-label={t.clearGuides}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: `${RULER_SIZE}px`,
          height: `${RULER_SIZE}px`,
          zIndex: 4,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: 'none',
          borderRight: `1px solid ${isDark ? 'rgba(63,63,70,0.85)' : 'rgba(212,212,216,0.95)'}`,
          borderBottom: `1px solid ${isDark ? 'rgba(63,63,70,0.85)' : 'rgba(212,212,216,0.95)'}`,
          backgroundColor: isDark ? '#18181b' : '#f4f4f5',
          color: guides.length > 0 ? '#ef4444' : isDark ? '#a1a1aa' : '#52525b',
          fontFamily: 'ui-monospace, monospace',
          fontSize: '8.5px',
          fontWeight: 700,
          cursor: guides.length > 0 ? 'pointer' : 'default',
          pointerEvents: 'auto',
        }}
      >
        {guides.length > 0 ? <Trash2 size={10} /> : 'px'}
      </button>

      {/* 参考线本体（9px 隐形抓取热区，双击或拖回标尺即删除） */}
      {guides.map((guide) => {
        const isDragging = activeGuideId === guide.id
        const isVertical = guide.axis === 'x'
        return (
          <div
            key={guide.id}
            title={t.doubleClickTip}
            onPointerDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
              startDraggingGuide(guide.id, guide.axis, guide.position)
            }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              setGuides((prev) => prev.filter((g) => g.id !== guide.id))
            }}
            style={{
              position: 'fixed',
              ...(isVertical
                ? {
                    left: `${guide.position - 4}px`,
                    top: `${RULER_SIZE}px`,
                    width: '9px',
                    bottom: 0,
                    cursor: 'ew-resize',
                  }
                : {
                    top: `${guide.position - 4}px`,
                    left: `${RULER_SIZE}px`,
                    height: '9px',
                    right: 0,
                    cursor: 'ns-resize',
                  }),
              pointerEvents: 'auto',
              zIndex: 2,
            }}
          >
            <div
              style={{
                position: 'absolute',
                ...(isVertical
                  ? { left: '4px', top: 0, bottom: 0, width: '1px' }
                  : { top: '4px', left: 0, right: 0, height: '1px' }),
                backgroundColor: isDragging ? '#ef4444' : '#3b82f6',
                boxShadow: '0 0 0 0.5px rgba(0, 0, 0, 0.18)',
              }}
            />

            {/* 坐标浮标（始终清晰标出精确 px） */}
            <div
              style={{
                position: 'absolute',
                ...(isVertical
                  ? { left: '8px', top: '8px' }
                  : { top: '8px', left: '8px' }),
                padding: '1px 5px',
                borderRadius: '4px',
                backgroundColor: isDragging ? '#ef4444' : '#3b82f6',
                color: '#ffffff',
                fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                fontSize: '10px',
                fontWeight: 700,
                lineHeight: '14px',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
              }}
            >
              {guide.axis.toUpperCase()}: {guide.position}px
            </div>
          </div>
        )
      })}

      {/* 相邻垂直参考线自动间距标尺 */}
      {xGuides.slice(0, -1).map((g, i) => {
        const next = xGuides[i + 1]
        const dist = next.position - g.position
        if (dist < 12) return null
        const mid = g.position + dist / 2
        return (
          <div
            key={`xdist-${g.id}-${next.id}`}
            style={{
              position: 'fixed',
              left: `${mid}px`,
              top: `${RULER_SIZE + 8}px`,
              transform: 'translateX(-50%)',
              padding: '1px 6px',
              borderRadius: '9999px',
              backgroundColor: isDark ? 'rgba(24, 24, 27, 0.92)' : 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(59, 130, 246, 0.55)',
              color: '#3b82f6',
              fontFamily: 'ui-monospace, monospace',
              fontSize: '10px',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              zIndex: 2,
            }}
          >
            ↔ {dist}px
          </div>
        )
      })}

      {/* 相邻水平参考线自动间距标尺 */}
      {yGuides.slice(0, -1).map((g, i) => {
        const next = yGuides[i + 1]
        const dist = next.position - g.position
        if (dist < 12) return null
        const mid = g.position + dist / 2
        return (
          <div
            key={`ydist-${g.id}-${next.id}`}
            style={{
              position: 'fixed',
              top: `${mid}px`,
              left: `${RULER_SIZE + 8}px`,
              transform: 'translateY(-50%)',
              padding: '1px 6px',
              borderRadius: '9999px',
              backgroundColor: isDark ? 'rgba(24, 24, 27, 0.92)' : 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(59, 130, 246, 0.55)',
              color: '#3b82f6',
              fontFamily: 'ui-monospace, monospace',
              fontSize: '10px',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              zIndex: 2,
            }}
          >
            ↕ {dist}px
          </div>
        )
      })}
    </div>
  )
}
