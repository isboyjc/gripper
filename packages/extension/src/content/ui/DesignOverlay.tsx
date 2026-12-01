import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  Blend,
  Upload,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  AlignHorizontalJustifyCenter,
  RotateCcw,
  MoveHorizontal,
  Scan,
} from 'lucide-react'
import type { DesignOverlayBlendMode } from '@/types'
import type { I18nMessages } from '@/i18n'

interface DesignOverlayProps {
  isActive: boolean
  theme: 'light' | 'dark'
  selectedElement?: Element | null
  t: I18nMessages['designOverlay']
  onClose: () => void
}

interface OverlayImageMeta {
  url: string
  naturalWidth: number
  naturalHeight: number
  name: string
}

const HUD_WIDTH = 308
const MIN_SCALE = 0.1
const MAX_SCALE = 2.5

function clampScale(val: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(val * 1000) / 1000))
}

/**
 * Figma 设计稿像素级叠图比对工具
 * - 支持 Cmd/Ctrl+V 直接粘贴 Figma 截图、拖拽图片或文件上传
 * - 图像层通过 Portal 挂到 document.body，确保 mix-blend-mode: difference 原生与真实网页逐像素做差值比对
 * - 完整适配响应式页面：支持 10%–250% 自由缩放滑块、精确 % / 目标宽 W(px) 输入、图面角标拖拽等比缩放、
 *   一键「适配视口」与「贴合选中元素」、实时设计稿/视口宽度对比指示器
 */
export function DesignOverlay({
  isActive,
  theme,
  selectedElement,
  t,
  onClose,
}: DesignOverlayProps) {
  const [image, setImage] = useState<OverlayImageMeta | null>(null)
  const [blendMode, setBlendMode] = useState<DesignOverlayBlendMode>('normal')
  const [opacity, setOpacity] = useState(55)
  const [savedNormalOpacity, setSavedNormalOpacity] = useState(55)
  const [scale, setScale] = useState(1)
  const [offsetX, setOffsetX] = useState(0)
  const [offsetY, setOffsetY] = useState(0)
  const [splitPercent, setSplitPercent] = useState(50)
  const [isLocked, setIsLocked] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const [isFixed, setIsFixed] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [scaleDraft, setScaleDraft] = useState<string | null>(null)
  const [widthDraft, setWidthDraft] = useState<string | null>(null)
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  )
  const [scrollX, setScrollX] = useState(() =>
    typeof window !== 'undefined' ? window.scrollX : 0
  )
  const [hudPos, setHudPos] = useState<{ x: number; y: number }>(() => ({
    x: Math.max(16, (typeof window !== 'undefined' ? window.innerWidth : 1200) - HUD_WIDTH - 20),
    y: 20,
  }))

  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)
  const activeDragCleanupRef = useRef<(() => void) | null>(null)
  const hudDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  )
  const imgDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  )

  useEffect(() => {
    return () => {
      activeDragCleanupRef.current?.()
      activeDragCleanupRef.current = null
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [])

  // 监听视口尺寸与横向滚动：实时更新视口宽度对比、HUD 防越界与卷帘精确裁剪
  useEffect(() => {
    if (!isActive) {
      activeDragCleanupRef.current?.()
      activeDragCleanupRef.current = null
      return
    }
    const onResize = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      setViewportWidth(vw)
      setHudPos((prev) => ({
        x: Math.min(Math.max(8, prev.x), Math.max(8, vw - HUD_WIDTH - 8)),
        y: Math.min(Math.max(8, prev.y), Math.max(8, vh - 60)),
      }))
    }
    const onScroll = () => setScrollX(window.scrollX)
    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      activeDragCleanupRef.current?.()
      activeDragCleanupRef.current = null
    }
  }, [isActive])

  const loadImageFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return
    const nextUrl = URL.createObjectURL(file)
    const probe = new Image()
    probe.onload = () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
      }
      objectUrlRef.current = nextUrl
      const vw = window.innerWidth
      // 自动识别 @2x 导出图（若宽度远大于视口自动给 0.5x，否则 1x）
      const autoScale = probe.naturalWidth > vw * 1.4 ? 0.5 : 1
      const renderedW = probe.naturalWidth * autoScale
      const centeredX = Math.round((vw - renderedW) / 2)

      setImage({
        url: nextUrl,
        naturalWidth: probe.naturalWidth,
        naturalHeight: probe.naturalHeight,
        name: file.name || 'clipboard-mockup.png',
      })
      setScale(autoScale)
      setOffsetX(Math.max(0, centeredX))
      setOffsetY(0)
      setIsVisible(true)
      setIsLocked(false)
    }
    probe.onerror = () => {
      URL.revokeObjectURL(nextUrl)
    }
    probe.src = nextUrl
  }, [])

  // 全局粘贴监听：Figma Copy as PNG 后直接 Cmd/Ctrl+V 即刻叠图
  useEffect(() => {
    if (!isActive) return
    const handlePaste = (e: ClipboardEvent) => {
      const target = (e.composedPath?.()[0] ?? e.target) as HTMLElement | null
      if (
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      ) {
        return
      }
      const items = e.clipboardData?.items
      if (!items) return
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            e.preventDefault()
            loadImageFile(file)
            break
          }
        }
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [isActive, loadImageFile])

  // 方向键 1px / 10px 精准微调（未锁定且有图时在 window 捕获阶段优先响应，避免与 Toolbar ↑/↓ 冲突）
  useEffect(() => {
    if (!isActive || !image || isLocked || !isVisible) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = (e.composedPath?.()[0] ?? e.target) as HTMLElement | null
      if (
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      ) {
        return
      }
      const step = e.shiftKey ? 10 : 1
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        e.stopImmediatePropagation()
        setOffsetY((y) => y - step)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        e.stopImmediatePropagation()
        setOffsetY((y) => y + step)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        e.stopImmediatePropagation()
        setOffsetX((x) => x - step)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopImmediatePropagation()
        setOffsetX((x) => x + step)
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [isActive, image, isLocked, isVisible])

  if (!isActive) return null

  const isDark = theme === 'dark'
  const bg = isDark ? 'rgba(18, 18, 22, 0.96)' : 'rgba(255, 255, 255, 0.97)'
  const surface = isDark ? 'rgba(39, 39, 42, 0.72)' : 'rgba(244, 244, 245, 0.94)'
  const border = isDark ? 'rgba(63, 63, 70, 0.75)' : 'rgba(228, 228, 231, 0.95)'
  const text = isDark ? '#fafafa' : '#09090b'
  const muted = isDark ? '#a1a1aa' : '#71717a'
  const primaryBg = isDark ? '#fafafa' : '#18181b'
  const primaryText = isDark ? '#09090b' : '#fafafa'

  const handleBlendModeSwitch = (next: DesignOverlayBlendMode) => {
    if (blendMode === 'normal' && next !== 'normal') {
      setSavedNormalOpacity(opacity)
      setOpacity(100)
    } else if (blendMode !== 'normal' && next === 'normal') {
      setOpacity(savedNormalOpacity)
    }
    setBlendMode(next)
  }

  const bindDragSession = (onMove: (ev: PointerEvent) => void, onEnd?: () => void) => {
    activeDragCleanupRef.current?.()
    const cleanup = () => {
      onEnd?.()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', cleanup)
      window.removeEventListener('pointercancel', cleanup)
      if (activeDragCleanupRef.current === cleanup) activeDragCleanupRef.current = null
    }
    activeDragCleanupRef.current = cleanup
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', cleanup)
    window.addEventListener('pointercancel', cleanup)
  }

  const handleHudPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    hudDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: hudPos.x,
      origY: hudPos.y,
    }
    bindDragSession(
      (ev) => {
        if (!hudDragRef.current) return
        const nextX = Math.min(
          Math.max(8, hudDragRef.current.origX + (ev.clientX - hudDragRef.current.startX)),
          Math.max(8, window.innerWidth - HUD_WIDTH - 8)
        )
        const nextY = Math.min(
          Math.max(8, hudDragRef.current.origY + (ev.clientY - hudDragRef.current.startY)),
          Math.max(8, window.innerHeight - 60)
        )
        setHudPos({ x: nextX, y: nextY })
      },
      () => {
        hudDragRef.current = null
      }
    )
  }

  const handleImagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isLocked) return
    e.preventDefault()
    e.stopPropagation()
    imgDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetX,
      origY: offsetY,
    }
    bindDragSession(
      (ev) => {
        if (!imgDragRef.current) return
        setOffsetX(Math.round(imgDragRef.current.origX + (ev.clientX - imgDragRef.current.startX)))
        setOffsetY(Math.round(imgDragRef.current.origY + (ev.clientY - imgDragRef.current.startY)))
      },
      () => {
        imgDragRef.current = null
      }
    )
  }

  // 右下角等比自由拖拽缩放手柄
  const handleCornerResizeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!image || isLocked) return
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX
    const startWidth = image.naturalWidth * scale
    setIsResizing(true)

    bindDragSession(
      (ev) => {
        const targetWidth = Math.max(40, startWidth + (ev.clientX - startX))
        setScale(clampScale(targetWidth / image.naturalWidth))
      },
      () => {
        setIsResizing(false)
      }
    )
  }

  const handleSplitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const updateSplit = (clientX: number) => {
      const pct = Math.min(98, Math.max(2, (clientX / Math.max(1, window.innerWidth)) * 100))
      setSplitPercent(Math.round(pct * 10) / 10)
    }
    updateSplit(e.clientX)
    bindDragSession((ev) => updateSplit(ev.clientX))
  }

  const handleClearImage = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
    setImage(null)
  }

  const handleCenterX = () => {
    if (!image) return
    const renderedW = image.naturalWidth * scale
    setOffsetX(Math.round((window.innerWidth - renderedW) / 2))
  }

  const handleFitWidth = () => {
    if (!image || image.naturalWidth <= 0) return
    setScale(clampScale(window.innerWidth / image.naturalWidth))
    setOffsetX(0)
  }

  // 一键贴合当前选中响应式容器的位置与宽度
  const handleMatchSelectedElement = () => {
    if (!image || !selectedElement || image.naturalWidth <= 0) return
    const rect = selectedElement.getBoundingClientRect()
    if (rect.width < 4) return
    const nextScale = clampScale(rect.width / image.naturalWidth)
    setScale(nextScale)
    setOffsetX(Math.round(rect.left + (isFixed ? 0 : window.scrollX)))
    setOffsetY(Math.round(rect.top + (isFixed ? 0 : window.scrollY)))
  }

  const handleTargetWidthChange = (rawWidth: number) => {
    if (!image || image.naturalWidth <= 0 || !Number.isFinite(rawWidth) || rawWidth < 20) return
    setScale(clampScale(rawWidth / image.naturalWidth))
  }

  // 切换随页滚动 / 固定视口时保持叠图停留在屏幕当前视觉位置，避免跳飞
  const handleToggleFixed = () => {
    const nextFixed = !isFixed
    setIsFixed(nextFixed)
    setOffsetX((x) => Math.round(nextFixed ? x - window.scrollX : x + window.scrollX))
    setOffsetY((y) => Math.round(nextFixed ? y - window.scrollY : y + window.scrollY))
  }

  const renderedWidth = image ? Math.round(image.naturalWidth * scale) : 0
  const renderedHeight = image ? Math.round(image.naturalHeight * scale) : 0
  const scalePercent = Math.round(scale * 100)
  const isViewportExactMatch = image !== null && Math.abs(renderedWidth - viewportWidth) <= 1

  // 卷帘裁剪与视口竖线像素级对齐（无论设计稿居中、偏移或任意缩放都 100% 严丝合缝）
  const splitViewportX = (splitPercent / 100) * viewportWidth
  const imgLeftViewportX = isFixed ? offsetX : offsetX - scrollX
  const splitClipRightPx = Math.max(
    0,
    Math.min(renderedWidth, Math.round(imgLeftViewportX + renderedWidth - splitViewportX))
  )

  const overlayLayer =
    image && isVisible && typeof document !== 'undefined' && document.body
      ? createPortal(
          <>
            <div
              data-gripper-ignore="true"
              onPointerDown={handleImagePointerDown}
              style={{
                position: isFixed ? 'fixed' : 'absolute',
                left: `${offsetX}px`,
                top: `${offsetY}px`,
                width: `${renderedWidth}px`,
                height: `${renderedHeight}px`,
                zIndex: 2147483640,
                opacity: opacity / 100,
                mixBlendMode: blendMode === 'difference' ? 'difference' : 'normal',
                clipPath:
                  blendMode === 'split' ? `inset(0 ${splitClipRightPx}px 0 0)` : undefined,
                pointerEvents: isLocked ? 'none' : 'auto',
                cursor: isLocked ? 'default' : 'move',
                userSelect: 'none',
                outline: isLocked ? 'none' : '1px dashed rgba(59, 130, 246, 0.78)',
              }}
            >
              <img
                src={image.url}
                alt="Design mockup overlay"
                draggable={false}
                style={{
                  display: 'block',
                  width: '100%',
                  height: '100%',
                  maxWidth: 'none',
                  pointerEvents: 'none',
                  userSelect: 'none',
                }}
              />

              {/* 未锁定时提供右下角自由等比缩放手柄 */}
              {!isLocked && (
                <div
                  onPointerDown={handleCornerResizeDown}
                  title={`${renderedWidth} × ${renderedHeight}px (${scalePercent}%)`}
                  style={{
                    position: 'absolute',
                    right: '-6px',
                    bottom: '-6px',
                    width: '14px',
                    height: '14px',
                    borderRadius: '3px',
                    backgroundColor: '#3b82f6',
                    border: '2px solid #ffffff',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
                    cursor: 'nwse-resize',
                    pointerEvents: 'auto',
                  }}
                />
              )}

              {/* 拖拽缩放中显示实时尺寸胶囊 */}
              {isResizing && (
                <div
                  style={{
                    position: 'absolute',
                    right: '10px',
                    bottom: '10px',
                    padding: '2px 7px',
                    borderRadius: '5px',
                    backgroundColor: 'rgba(9, 9, 11, 0.9)',
                    color: '#fafafa',
                    fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                    fontSize: '11px',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                  }}
                >
                  {renderedWidth} × {renderedHeight}px ({scalePercent}%)
                </div>
              )}
            </div>

            {blendMode === 'split' && (
              <div
                data-gripper-ignore="true"
                onPointerDown={handleSplitPointerDown}
                style={{
                  position: 'fixed',
                  top: 0,
                  bottom: 0,
                  left: `${splitPercent}%`,
                  transform: 'translateX(-50%)',
                  width: '18px',
                  zIndex: 2147483643,
                  cursor: 'ew-resize',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'auto',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    width: '2px',
                    backgroundColor: '#3b82f6',
                    boxShadow: '0 0 0 1px rgba(0,0,0,0.35)',
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    width: '28px',
                    height: '28px',
                    borderRadius: '9999px',
                    backgroundColor: '#18181b',
                    color: '#fafafa',
                    border: '2px solid #3b82f6',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MoveHorizontal size={13} />
                </div>
              </div>
            )}
          </>,
          document.body
        )
      : null

  const blendModes: Array<{ id: DesignOverlayBlendMode; label: string }> = [
    { id: 'normal', label: t.modeNormal },
    { id: 'difference', label: t.modeDiff },
    { id: 'split', label: t.modeSplit },
  ]

  return (
    <>
      {overlayLayer}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) loadImageFile(file)
          e.target.value = ''
        }}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragOver(true)
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragOver(false)
          const file = e.dataTransfer.files?.[0]
          if (file) loadImageFile(file)
        }}
        style={{
          position: 'fixed',
          left: hudPos.x,
          top: hudPos.y,
          width: `${HUD_WIDTH}px`,
          zIndex: 2147483647,
          backgroundColor: bg,
          color: text,
          border: `1px solid ${isDragOver ? '#3b82f6' : border}`,
          borderRadius: '13px',
          boxShadow: isDark
            ? '0 18px 44px -10px rgba(0,0,0,0.75)'
            : '0 18px 44px -10px rgba(0,0,0,0.18)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          overflow: 'hidden',
          pointerEvents: 'auto',
        }}
      >
        {/* 可拖拽标题栏 */}
        <div
          onPointerDown={handleHudPointerDown}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            padding: '9px 11px',
            borderBottom: isCollapsed ? 'none' : `1px solid ${border}`,
            cursor: 'grab',
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
            <Blend size={14} style={{ color: '#3b82f6', flexShrink: 0 }} />
            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {t.title}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
            {image && (
              <button
                type="button"
                onClick={() => setIsCollapsed((prev) => !prev)}
                aria-label={isCollapsed ? 'Expand' : 'Collapse'}
                style={{
                  width: '24px',
                  height: '24px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '6px',
                  border: 'none',
                  background: 'transparent',
                  color: muted,
                  cursor: 'pointer',
                }}
              >
                {isCollapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Design Overlay"
              style={{
                width: '24px',
                height: '24px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '6px',
                border: 'none',
                background: 'transparent',
                color: muted,
                cursor: 'pointer',
              }}
            >
              <X size={13} />
            </button>
          </div>
        </div>

        {!isCollapsed &&
          (!image ? (
            <div style={{ padding: '12px' }}>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  width: '100%',
                  padding: '20px 14px',
                  borderRadius: '10px',
                  border: `1.5px dashed ${isDragOver ? '#3b82f6' : border}`,
                  backgroundColor: isDragOver ? 'rgba(59,130,246,0.08)' : surface,
                  color: text,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
              >
                <Upload size={18} style={{ color: '#3b82f6' }} />
                <div style={{ fontSize: '12px', fontWeight: 600 }}>{t.dropTitle}</div>
                <div style={{ fontSize: '10.5px', color: muted, lineHeight: 1.4 }}>
                  {t.dropHint}
                </div>
                <span
                  style={{
                    marginTop: '4px',
                    padding: '4px 12px',
                    borderRadius: '6px',
                    backgroundColor: primaryBg,
                    color: primaryText,
                    fontSize: '11px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.uploadBtn}
                </span>
              </button>
            </div>
          ) : (
            <div style={{ padding: '10px 11px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {/* 1. 比对模式：正常 / 差值 / 卷帘 */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '2px',
                  padding: '2px',
                  borderRadius: '8px',
                  backgroundColor: surface,
                  border: `1px solid ${border}`,
                }}
              >
                {blendModes.map((m) => {
                  const active = blendMode === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleBlendModeSwitch(m.id)}
                      style={{
                        padding: '4px 6px',
                        borderRadius: '6px',
                        border: 'none',
                        fontSize: '11px',
                        fontWeight: active ? 600 : 500,
                        whiteSpace: 'nowrap',
                        cursor: 'pointer',
                        backgroundColor: active
                          ? isDark
                            ? '#27272a'
                            : '#ffffff'
                          : 'transparent',
                        color: active ? text : muted,
                        boxShadow: active
                          ? isDark
                            ? '0 1px 2px rgba(0,0,0,0.35)'
                            : '0 1px 2px rgba(0,0,0,0.08)'
                          : 'none',
                      }}
                    >
                      {m.label}
                    </button>
                  )
                })}
              </div>

              {/* 实时响应式宽度对比提示条：设计稿当前宽度 vs 浏览器视口宽度 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                  padding: '4px 7px',
                  borderRadius: '6px',
                  backgroundColor: surface,
                  border: `1px solid ${isViewportExactMatch ? 'rgba(16,185,129,0.45)' : border}`,
                  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                  fontSize: '10px',
                }}
              >
                <span style={{ color: muted, whiteSpace: 'nowrap' }}>
                  {t.mockupLabel}{' '}
                  <strong style={{ color: text }}>{renderedWidth}px</strong>
                </span>
                <span style={{ color: muted, whiteSpace: 'nowrap' }}>
                  {t.viewportLabel}{' '}
                  <strong style={{ color: isViewportExactMatch ? '#10b981' : text }}>
                    {viewportWidth}px{isViewportExactMatch ? ' ✓ 1:1' : ''}
                  </strong>
                </span>
              </div>

              {/* 2. 不透明度自由滑块 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                <span style={{ color: muted, whiteSpace: 'nowrap', minWidth: '46px' }}>
                  {t.opacity}
                </span>
                <input
                  type="range"
                  aria-label={t.opacity}
                  min={0}
                  max={100}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  style={{ flex: 1, accentColor: '#3b82f6', cursor: 'pointer' }}
                />
                <span
                  style={{
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '10.5px',
                    width: '40px',
                    textAlign: 'right',
                    flexShrink: 0,
                  }}
                >
                  {opacity}%
                </span>
              </div>

              {/* 3. 缩放自由滑块（10%–250%）+ 精确百分比输入 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                <span style={{ color: muted, whiteSpace: 'nowrap', minWidth: '46px' }}>
                  {t.scale}
                </span>
                <input
                  type="range"
                  aria-label={t.scale}
                  min={10}
                  max={250}
                  step={1}
                  value={scalePercent}
                  onChange={(e) => setScale(clampScale(Number(e.target.value) / 100))}
                  style={{ flex: 1, accentColor: '#3b82f6', cursor: 'pointer' }}
                />
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    width: '48px',
                    padding: '1px 4px',
                    borderRadius: '5px',
                    backgroundColor: surface,
                    border: `1px solid ${border}`,
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '10.5px',
                    flexShrink: 0,
                  }}
                >
                  <input
                    type="number"
                    aria-label="Scale percentage"
                    min={10}
                    max={250}
                    value={scaleDraft ?? String(scalePercent)}
                    onFocus={(e) => {
                      setScaleDraft(String(scalePercent))
                      e.currentTarget.select()
                    }}
                    onChange={(e) => {
                      const raw = e.target.value
                      setScaleDraft(raw)
                      const pct = parseInt(raw, 10)
                      if (Number.isFinite(pct) && pct >= 10 && pct <= 250) {
                        setScale(clampScale(pct / 100))
                      }
                    }}
                    onBlur={() => {
                      if (scaleDraft !== null) {
                        const pct = parseInt(scaleDraft, 10)
                        if (Number.isFinite(pct)) setScale(clampScale(pct / 100))
                      }
                      setScaleDraft(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: text,
                      fontFamily: 'inherit',
                      fontSize: 'inherit',
                      textAlign: 'right',
                      outline: 'none',
                    }}
                  />
                  <span style={{ color: muted, fontSize: '9.5px' }}>%</span>
                </div>
              </div>

              {/* 4. 响应式缩放快捷预设：0.5× / 1× / 适配视口 / 贴合选中元素 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {[0.5, 1].map((preset) => {
                  const active = Math.abs(scale - preset) < 0.01
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setScale(preset)}
                      style={{
                        padding: '3px 7px',
                        borderRadius: '6px',
                        border: `1px solid ${active ? '#3b82f6' : border}`,
                        backgroundColor: active ? 'rgba(59,130,246,0.14)' : surface,
                        color: active ? '#3b82f6' : text,
                        fontFamily: 'ui-monospace, monospace',
                        fontSize: '10.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {preset}×
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={handleFitWidth}
                  style={{
                    flex: 1,
                    padding: '3px 7px',
                    borderRadius: '6px',
                    border: `1px solid ${border}`,
                    backgroundColor: surface,
                    color: text,
                    fontSize: '10.5px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.fitWidth}
                </button>
                <button
                  type="button"
                  onClick={handleMatchSelectedElement}
                  disabled={!selectedElement}
                  title={t.matchElementTip}
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '3px',
                    padding: '3px 7px',
                    borderRadius: '6px',
                    border: `1px solid ${border}`,
                    backgroundColor: surface,
                    color: text,
                    fontSize: '10.5px',
                    fontWeight: 500,
                    cursor: selectedElement ? 'pointer' : 'not-allowed',
                    opacity: selectedElement ? 1 : 0.45,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Scan size={10} style={{ flexShrink: 0 }} />
                  <span>{t.matchElement}</span>
                </button>
              </div>

              {/* 5. 坐标 X / Y + 目标宽度 W(px) + 居中 + 复位 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <label
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                    padding: '3px 5px',
                    borderRadius: '6px',
                    backgroundColor: surface,
                    border: `1px solid ${border}`,
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '10px',
                    minWidth: 0,
                  }}
                >
                  <span style={{ color: muted }}>X</span>
                  <input
                    type="number"
                    value={offsetX}
                    onChange={(e) => setOffsetX(parseInt(e.target.value, 10) || 0)}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: text,
                      fontFamily: 'inherit',
                      fontSize: 'inherit',
                      outline: 'none',
                    }}
                  />
                </label>

                <label
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                    padding: '3px 5px',
                    borderRadius: '6px',
                    backgroundColor: surface,
                    border: `1px solid ${border}`,
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '10px',
                    minWidth: 0,
                  }}
                >
                  <span style={{ color: muted }}>Y</span>
                  <input
                    type="number"
                    value={offsetY}
                    onChange={(e) => setOffsetY(parseInt(e.target.value, 10) || 0)}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: text,
                      fontFamily: 'inherit',
                      fontSize: 'inherit',
                      outline: 'none',
                    }}
                  />
                </label>

                <label
                  style={{
                    flex: 1.15,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                    padding: '3px 5px',
                    borderRadius: '6px',
                    backgroundColor: surface,
                    border: `1px solid ${border}`,
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '10px',
                    minWidth: 0,
                  }}
                >
                  <span style={{ color: muted }}>W</span>
                  <input
                    type="number"
                    aria-label="Target width"
                    value={widthDraft ?? String(renderedWidth)}
                    onFocus={(e) => {
                      setWidthDraft(String(renderedWidth))
                      e.currentTarget.select()
                    }}
                    onChange={(e) => {
                      const raw = e.target.value
                      setWidthDraft(raw)
                      const w = parseInt(raw, 10)
                      if (Number.isFinite(w) && w >= 40) handleTargetWidthChange(w)
                    }}
                    onBlur={() => {
                      if (widthDraft !== null) {
                        const w = parseInt(widthDraft, 10)
                        if (Number.isFinite(w)) handleTargetWidthChange(w)
                      }
                      setWidthDraft(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: text,
                      fontFamily: 'inherit',
                      fontSize: 'inherit',
                      outline: 'none',
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={handleCenterX}
                  title={t.centerX}
                  aria-label={t.centerX}
                  style={{
                    width: '26px',
                    height: '26px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '6px',
                    border: `1px solid ${border}`,
                    backgroundColor: surface,
                    color: text,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <AlignHorizontalJustifyCenter size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOffsetX(0)
                    setOffsetY(0)
                    setScale(1)
                  }}
                  title={t.reset}
                  aria-label={t.reset}
                  style={{
                    width: '26px',
                    height: '26px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '6px',
                    border: `1px solid ${border}`,
                    backgroundColor: surface,
                    color: text,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <RotateCcw size={12} />
                </button>
              </div>

              {/* 6. 锁定穿透 / 随页滚动 / 显隐 / 换图 / 清除 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <button
                  type="button"
                  onClick={() => setIsLocked((prev) => !prev)}
                  style={{
                    flex: 1,
                    height: '28px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                    padding: '0 8px',
                    borderRadius: '7px',
                    border: `1px solid ${isLocked ? 'transparent' : border}`,
                    backgroundColor: isLocked ? primaryBg : surface,
                    color: isLocked ? primaryText : text,
                    fontSize: '11px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                >
                  {isLocked ? <Unlock size={11} /> : <Lock size={11} />}
                  <span>{isLocked ? t.unlock : t.lock}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFixed}
                  style={{
                    height: '28px',
                    padding: '0 8px',
                    borderRadius: '7px',
                    border: `1px solid ${border}`,
                    backgroundColor: surface,
                    color: text,
                    fontSize: '10.5px',
                    fontWeight: 500,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                >
                  {isFixed ? t.fixedViewport : t.scrollWithPage}
                </button>

                <button
                  type="button"
                  onClick={() => setIsVisible((prev) => !prev)}
                  title={isVisible ? t.hide : t.show}
                  aria-label={isVisible ? t.hide : t.show}
                  style={{
                    width: '28px',
                    height: '28px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '7px',
                    border: `1px solid ${border}`,
                    backgroundColor: surface,
                    color: isVisible ? text : muted,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {isVisible ? <Eye size={12} /> : <EyeOff size={12} />}
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={t.replace}
                  aria-label={t.replace}
                  style={{
                    width: '28px',
                    height: '28px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '7px',
                    border: `1px solid ${border}`,
                    backgroundColor: surface,
                    color: text,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <Upload size={12} />
                </button>

                <button
                  type="button"
                  onClick={handleClearImage}
                  title={t.clear}
                  aria-label={t.clear}
                  style={{
                    width: '28px',
                    height: '28px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '7px',
                    border: `1px solid ${border}`,
                    backgroundColor: surface,
                    color: '#ef4444',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}

        {!isCollapsed && image && (
          <div
            style={{
              padding: '5px 11px',
              borderTop: `1px solid ${border}`,
              backgroundColor: isDark ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.02)',
              fontSize: '10px',
              color: muted,
              textAlign: 'center',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {isLocked ? t.lockedTip : t.nudgeHint}
          </div>
        )}
      </div>
    </>
  )
}
