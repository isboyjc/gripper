import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import {
  Copy,
  Check,
  PanelRight,
  Camera,
  X,
  Pin,
  PinOff,
  Sparkles,
  Code2,
  Layers,
} from 'lucide-react'
import { TailwindIcon } from '@/components/TailwindIcon'
import { PromptPreviewBody } from '@/components/PromptPreviewBody'
import { buildAIContextPrompt, estimateTokenCount } from '@/lib/aiContext'
import { copyTextToClipboard } from '@/lib/clipboard'
import type { AIPromptMode, SelectedElementInfo } from '@/types'
import type { I18nMessages, Locale } from '@/i18n'

interface QuickInspectorCardProps {
  elementInfo: SelectedElementInfo | null
  anchorRect: DOMRect | null
  theme: 'light' | 'dark'
  locale: Locale
  liveEdits?: Record<string, string>
  aiMode: AIPromptMode
  onAiModeChange: (mode: AIPromptMode) => void
  onCopyForAi: (mode: AIPromptMode) => void
  t: I18nMessages['quickCard']
  onClose: () => void
  onOpenSidePanel: () => void
  onScreenshot: () => void
  onCopySuccess: (message: string, colorSwatch?: string) => void
}

const CARD_WIDTH = 308
const PREVIEW_WIDTH = 328
const PREVIEW_GAP = 10

export function QuickInspectorCard({
  elementInfo,
  anchorRect,
  theme,
  locale,
  liveEdits,
  aiMode,
  onAiModeChange,
  onCopyForAi,
  t,
  onClose,
  onOpenSidePanel,
  onScreenshot,
  onCopySuccess,
}: QuickInspectorCardProps) {
  const [pinnedPos, setPinnedPos] = useState<{ x: number; y: number } | null>(null)
  const [copiedBtn, setCopiedBtn] = useState<'css' | 'tw' | 'sel' | 'ai' | 'fw' | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [hoveredMode, setHoveredMode] = useState<AIPromptMode | null>(null)
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  )
  const dragCleanupRef = useRef<(() => void) | null>(null)
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearHoverTimers = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      clearHoverTimers()
      dragCleanupRef.current?.()
      dragCleanupRef.current = null
    }
  }, [clearHoverTimers])

  useEffect(() => {
    if (!pinnedPos) return
    const onResize = () => {
      setPinnedPos((prev) =>
        prev
          ? {
              x: Math.min(Math.max(8, prev.x), Math.max(8, window.innerWidth - CARD_WIDTH - 8)),
              y: Math.min(Math.max(8, prev.y), Math.max(8, window.innerHeight - 140)),
            }
          : null
      )
    }
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [pinnedPos])

  const schedulePreviewOpen = useCallback((delayMs = 150) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (delayMs === 0) {
      if (openTimerRef.current) {
        clearTimeout(openTimerRef.current)
        openTimerRef.current = null
      }
      setIsPreviewOpen(true)
      return
    }
    if (!openTimerRef.current) {
      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null
        setIsPreviewOpen(true)
      }, delayMs)
    }
  }, [])

  const schedulePreviewClose = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null
      setIsPreviewOpen(false)
      setHoveredMode(null)
    }, 210)
  }, [])

  const handleCopy = useCallback(
    async (kind: 'css' | 'tw' | 'sel' | 'fw', text: string, toastMsg: string) => {
      const ok = await copyTextToClipboard(text)
      if (!ok) return
      setCopiedBtn(kind)
      onCopySuccess(toastMsg)
      setTimeout(() => setCopiedBtn((prev) => (prev === kind ? null : prev)), 1500)
    },
    [onCopySuccess]
  )

  const handleTriggerAiCopy = useCallback(() => {
    onCopyForAi(aiMode)
    setCopiedBtn('ai')
    setTimeout(() => setCopiedBtn((prev) => (prev === 'ai' ? null : prev)), 1500)
  }, [aiMode, onCopyForAi])

  const effectivePreviewMode = hoveredMode ?? aiMode

  const previewPrompt = useMemo(() => {
    if (!elementInfo || !isPreviewOpen) return ''
    return buildAIContextPrompt(elementInfo, effectivePreviewMode, liveEdits, locale)
  }, [elementInfo, isPreviewOpen, effectivePreviewMode, liveEdits, locale])

  const previewTokens = useMemo(
    () => (previewPrompt ? estimateTokenCount(previewPrompt) : 0),
    [previewPrompt]
  )

  if (!elementInfo || !anchorRect) return null

  const isDark = theme === 'dark'
  const bg = isDark ? 'rgba(18, 18, 22, 0.96)' : 'rgba(255, 255, 255, 0.97)'
  const surface = isDark ? 'rgba(39, 39, 42, 0.65)' : 'rgba(244, 244, 245, 0.92)'
  const border = isDark ? 'rgba(63, 63, 70, 0.72)' : 'rgba(228, 228, 231, 0.95)'
  const text = isDark ? '#fafafa' : '#09090b'
  const muted = isDark ? '#a1a1aa' : '#71717a'
  const primaryBg = isDark ? '#fafafa' : '#18181b'
  const primaryText = isDark ? '#09090b' : '#fafafa'

  const computeAutoPos = () => {
    const margin = 12
    const estHeight = elementInfo.frameworkInfo ? 296 : 266
    let x = anchorRect.right + margin
    let y = anchorRect.top

    if (x + CARD_WIDTH > window.innerWidth - margin) {
      x = anchorRect.left - CARD_WIDTH - margin
    }
    if (x < margin) {
      x = Math.min(Math.max(anchorRect.left, margin), window.innerWidth - CARD_WIDTH - margin)
      y = anchorRect.bottom + margin
    }
    if (y + estHeight > window.innerHeight - 68) {
      y = Math.max(margin, window.innerHeight - estHeight - 68)
    }
    if (y < margin) y = margin

    return { x, y }
  }

  const pos = pinnedPos || computeAutoPos()

  // 侧边实时 Prompt 预览卡优先贴右侧，放不下时自动翻转至左侧
  const canPlacePreviewRight =
    pos.x + CARD_WIDTH + PREVIEW_GAP + PREVIEW_WIDTH <= window.innerWidth - 12
  const previewLeft = canPlacePreviewRight
    ? pos.x + CARD_WIDTH + PREVIEW_GAP
    : Math.max(12, pos.x - PREVIEW_WIDTH - PREVIEW_GAP)
  const previewTop = Math.min(
    Math.max(12, pos.y),
    Math.max(12, window.innerHeight - 380)
  )

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    dragCleanupRef.current?.()
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    }
    const handleMove = (ev: PointerEvent) => {
      if (!dragRef.current) return
      const nextX = Math.min(
        Math.max(8, dragRef.current.origX + (ev.clientX - dragRef.current.startX)),
        Math.max(8, window.innerWidth - CARD_WIDTH - 8)
      )
      const nextY = Math.min(
        Math.max(8, dragRef.current.origY + (ev.clientY - dragRef.current.startY)),
        Math.max(8, window.innerHeight - 140)
      )
      setPinnedPos({ x: nextX, y: nextY })
    }
    const handleUp = () => {
      dragRef.current = null
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleUp)
      if (dragCleanupRef.current === handleUp) dragCleanupRef.current = null
    }
    dragCleanupRef.current = handleUp
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleUp)
  }

  const primaryTypo = elementInfo.typography[0]
  const fontShort = primaryTypo
    ? primaryTypo.fontFamily.split(',')[0].replace(/['"]/g, '').trim()
    : null

  const cssText = elementInfo.computedStyles
    ? Object.entries(elementInfo.computedStyles)
        .map(([k, v]) => `${k}: ${v};`)
        .join('\n')
    : ''

  const { padding, margin } = elementInfo.boxModel
  const hasPad = padding.top || padding.right || padding.bottom || padding.left
  const hasMargin = margin.top || margin.right || margin.bottom || margin.left

  const contrast = elementInfo.contrast
  const contrastBadgeColor =
    contrast?.level === 'AAA'
      ? '#16a34a'
      : contrast?.level === 'AA'
        ? '#0ea5e9'
        : contrast?.level === 'AA Large'
          ? '#d97706'
          : '#dc2626'

  const uniqueColors = Array.from(
    new Map(elementInfo.colors.slice(0, 8).map((c) => [c.hex, c])).values()
  ).slice(0, 3)

  const fw = elementInfo.frameworkInfo
  const fwLocation = fw?.sourceFile
    ? `${fw.sourceFile.split('/').slice(-2).join('/')}${fw.sourceLine ? `:${fw.sourceLine}` : ''}`
    : null

  const editCount = liveEdits
    ? Object.values(liveEdits).filter((v) => v.trim() !== '').length
    : 0

  const aiModes: Array<{
    id: AIPromptMode
    short: string
    title: string
    desc: string
  }> = [
    {
      id: 'replicate',
      short: t.aiModeReplicate,
      title: t.aiModeReplicateTitle,
      desc: t.aiModeReplicateDesc,
    },
    {
      id: 'fix',
      short: t.aiModeFix,
      title: t.aiModeFixTitle,
      desc: t.aiModeFixDesc,
    },
    {
      id: 'spec',
      short: t.aiModeSpec,
      title: t.aiModeSpecTitle,
      desc: t.aiModeSpecDesc,
    },
  ]

  const previewModeMeta = aiModes.find((m) => m.id === effectivePreviewMode) ?? aiModes[0]

  return (
    <>
      <div
        style={{
          position: 'fixed',
          left: pos.x,
          top: pos.y,
          width: `${CARD_WIDTH}px`,
          zIndex: 2147483646,
          backgroundColor: bg,
          color: text,
          border: `1px solid ${border}`,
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
        {/* 可拖拽头部：选择器 + 尺寸 + Shadow DOM / 框架组件标识 */}
        <div
          onPointerDown={handlePointerDown}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '6px',
            padding: '10px 11px 9px',
            borderBottom: `1px solid ${border}`,
            cursor: 'grab',
            userSelect: 'none',
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <button
              type="button"
              onClick={() => void handleCopy('sel', elementInfo.selector, elementInfo.selector)}
              title={elementInfo.selector}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                maxWidth: '100%',
                background: 'none',
                border: 'none',
                padding: 0,
                color: '#3b82f6',
                fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {elementInfo.selector}
              </span>
              {copiedBtn === 'sel' && <Check size={11} style={{ color: '#22c55e', flexShrink: 0 }} />}
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '5px',
                marginTop: '3px',
              }}
            >
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                  fontSize: '10px',
                  color: muted,
                  whiteSpace: 'nowrap',
                }}
              >
                {elementInfo.dimensions?.width ?? 0} × {elementInfo.dimensions?.height ?? 0} px
              </span>

              {elementInfo.inShadowDom && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    padding: '1px 5px',
                    borderRadius: '4px',
                    backgroundColor: 'rgba(20, 184, 166, 0.14)',
                    color: isDark ? '#2dd4bf' : '#0f766e',
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '9.5px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Layers size={9} />
                  {t.shadowTag}
                </span>
              )}
            </div>

            {fw && (
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    'fw',
                    fw.sourceFile
                      ? `${fw.sourceFile}${fw.sourceLine ? `:${fw.sourceLine}` : ''}`
                      : `<${fw.componentName} />`,
                    fwLocation || `<${fw.componentName} />`
                  )
                }
                title={fw.sourceFile || fw.componentStack.join(' < ')}
                style={{
                  marginTop: '5px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  maxWidth: '100%',
                  padding: '2px 6px',
                  borderRadius: '5px',
                  border: '1px solid rgba(16, 185, 129, 0.28)',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  color: isDark ? '#34d399' : '#059669',
                  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                  fontSize: '10px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Code2 size={10} style={{ flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  &lt;{fw.componentName} /&gt;{fwLocation ? ` · ${fwLocation}` : ''}
                </span>
                {copiedBtn === 'fw' && <Check size={10} style={{ flexShrink: 0 }} />}
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setPinnedPos(pinnedPos ? null : pos)}
              title={pinnedPos ? t.unpin : t.pin}
              aria-label={pinnedPos ? t.unpin : t.pin}
              style={{
                width: '24px',
                height: '24px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '6px',
                border: 'none',
                background: pinnedPos ? 'rgba(59,130,246,0.18)' : 'transparent',
                color: pinnedPos ? '#3b82f6' : muted,
                cursor: 'pointer',
              }}
            >
              {pinnedPos ? <PinOff size={12} /> : <Pin size={12} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick card"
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

        {/* 速查信息区 */}
        <div style={{ padding: '10px 11px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {primaryTypo && fontShort && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '11px',
              }}
            >
              <span style={{ color: muted, flexShrink: 0, whiteSpace: 'nowrap' }}>{t.typography}</span>
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  color: text,
                }}
                title={`${fontShort} ${primaryTypo.fontSize}/${primaryTypo.lineHeight} ${primaryTypo.fontWeight}`}
              >
                {fontShort} · {primaryTypo.fontSize} · {primaryTypo.fontWeight}
              </span>
            </div>
          )}

          {(hasPad || hasMargin) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '11px',
              }}
            >
              <span style={{ color: muted, flexShrink: 0, whiteSpace: 'nowrap' }}>{t.spacing}</span>
              <div
                style={{
                  display: 'flex',
                  gap: '6px',
                  fontFamily: 'ui-monospace, monospace',
                  fontSize: '10px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {hasPad ? (
                  <span style={{ color: '#22c55e' }}>
                    P:{Math.round(padding.top)} {Math.round(padding.right)} {Math.round(padding.bottom)} {Math.round(padding.left)}
                  </span>
                ) : null}
                {hasMargin ? (
                  <span style={{ color: '#f59e0b' }}>
                    M:{Math.round(margin.top)} {Math.round(margin.right)} {Math.round(margin.bottom)} {Math.round(margin.left)}
                  </span>
                ) : null}
              </div>
            </div>
          )}

          {(uniqueColors.length > 0 || contrast) && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', minWidth: 0 }}>
                {uniqueColors.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => {
                      void copyTextToClipboard(c.hex)
                      onCopySuccess(c.hex, c.hex)
                    }}
                    title={`${c.hex} (${c.property})`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '2px 5px',
                      borderRadius: '5px',
                      border: `1px solid ${border}`,
                      backgroundColor: surface,
                      color: text,
                      fontFamily: 'ui-monospace, monospace',
                      fontSize: '10px',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span
                      style={{
                        width: '9px',
                        height: '9px',
                        borderRadius: '2px',
                        backgroundColor: c.hex,
                        border: '1px solid rgba(128,128,128,0.35)',
                        flexShrink: 0,
                      }}
                    />
                    <span>{c.hex}</span>
                  </button>
                ))}
              </div>

              {contrast && (
                <span
                  title={`${t.contrast}: ${contrast.ratio}:1 (${contrast.level})`}
                  style={{
                    flexShrink: 0,
                    padding: '2px 5px',
                    borderRadius: '5px',
                    backgroundColor: `${contrastBadgeColor}22`,
                    color: contrastBadgeColor,
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '10px',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {contrast.ratio}:1 {contrast.level}
                </span>
              )}
            </div>
          )}

          {/* 单行 3 Tab + 复制 Prompt（无多余文字行，悬停任意 Tab 或按钮均在右侧弹出实时 Prompt 预览） */}
          <div
            style={{
              marginTop: '2px',
              paddingTop: '8px',
              borderTop: `1px solid ${border}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div
              onMouseLeave={schedulePreviewClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '6px',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '2px',
                  padding: '2px',
                  borderRadius: '7px',
                  backgroundColor: surface,
                  border: `1px solid ${border}`,
                  flexShrink: 0,
                }}
              >
                {aiModes.map((m) => {
                  const active = aiMode === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onMouseEnter={() => {
                        setHoveredMode(m.id)
                        schedulePreviewOpen(isPreviewOpen ? 0 : 140)
                      }}
                      onClick={() => {
                        onAiModeChange(m.id)
                        setHoveredMode(m.id)
                        schedulePreviewOpen(0)
                      }}
                      style={{
                        position: 'relative',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '3px 7px',
                        borderRadius: '5px',
                        border: 'none',
                        fontSize: '10.5px',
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
                            ? '0 1px 2px rgba(0, 0, 0, 0.35)'
                            : '0 1px 2px rgba(0, 0, 0, 0.08)'
                          : 'none',
                      }}
                    >
                      <span>{m.short}</span>
                      {m.id === 'fix' && editCount > 0 && (
                        <span
                          aria-hidden="true"
                          style={{
                            width: '5px',
                            height: '5px',
                            borderRadius: '9999px',
                            backgroundColor: '#10b981',
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onMouseEnter={() => {
                  setHoveredMode(null)
                  schedulePreviewOpen(isPreviewOpen ? 0 : 140)
                }}
                onClick={handleTriggerAiCopy}
                title={`${t.copyAi} (Shift+A)`}
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: '28px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  padding: '0 8px',
                  borderRadius: '7px',
                  border: 'none',
                  backgroundColor: copiedBtn === 'ai' ? '#16a34a' : primaryBg,
                  color: copiedBtn === 'ai' ? '#ffffff' : primaryText,
                  fontSize: '11px',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                {copiedBtn === 'ai' ? (
                  <Check size={12} style={{ flexShrink: 0 }} />
                ) : (
                  <Sparkles size={12} style={{ flexShrink: 0 }} />
                )}
                <span>{copiedBtn === 'ai' ? t.copied : t.copyAi}</span>
              </button>
            </div>

            {/* 快捷样式/工具行 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr auto auto',
                gap: '5px',
              }}
            >
              <button
                type="button"
                onClick={() => void handleCopy('css', cssText, 'CSS')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  padding: '5px 8px',
                  borderRadius: '7px',
                  border: `1px solid ${border}`,
                  backgroundColor: surface,
                  color: text,
                  fontSize: '11px',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                {copiedBtn === 'css' ? <Check size={12} style={{ color: '#22c55e' }} /> : <Copy size={12} />}
                <span>{copiedBtn === 'css' ? t.copied : t.copyCss}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    'tw',
                    elementInfo.tailwindClasses || '',
                    elementInfo.tailwindClasses || 'Tailwind'
                  )
                }
                disabled={!elementInfo.tailwindClasses}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  padding: '5px 8px',
                  borderRadius: '7px',
                  border: `1px solid ${border}`,
                  backgroundColor: copiedBtn === 'tw' ? 'rgba(22,163,74,0.18)' : surface,
                  color: copiedBtn === 'tw' ? '#22c55e' : text,
                  fontSize: '11px',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  cursor: elementInfo.tailwindClasses ? 'pointer' : 'not-allowed',
                  opacity: elementInfo.tailwindClasses ? 1 : 0.45,
                }}
              >
                {copiedBtn === 'tw' ? <Check size={12} /> : <TailwindIcon size={13} style={{ color: '#0ea5e9' }} />}
                <span>{copiedBtn === 'tw' ? t.copied : t.copyTailwind}</span>
              </button>

              <button
                type="button"
                onClick={onScreenshot}
                title={`${t.screenshot} (C)`}
                aria-label={t.screenshot}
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
                }}
              >
                <Camera size={13} />
              </button>

              <button
                type="button"
                onClick={onOpenSidePanel}
                title={`${t.openPanel} (S)`}
                aria-label={t.openPanel}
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
                }}
              >
                <PanelRight size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* 底部微提示 */}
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
          {t.wheelTip}
        </div>
      </div>

      {/* 悬停侧边实时 Prompt 预览浮窗（划过任意 Tab 或复制按钮即时切换，移入可滚动查看全文） */}
      {isPreviewOpen && previewPrompt && (
        <div
          role="tooltip"
          onMouseEnter={() => schedulePreviewOpen(0)}
          onMouseLeave={schedulePreviewClose}
          style={{
            position: 'fixed',
            left: previewLeft,
            top: previewTop,
            width: `${PREVIEW_WIDTH}px`,
            maxWidth: 'calc(100vw - 24px)',
            zIndex: 2147483647,
            backgroundColor: bg,
            color: text,
            border: `1px solid ${border}`,
            borderRadius: '12px',
            boxShadow: isDark
              ? '0 20px 50px -10px rgba(0,0,0,0.82)'
              : '0 20px 50px -10px rgba(0,0,0,0.2)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            overflow: 'hidden',
            pointerEvents: 'auto',
          }}
        >
          {/* 预览浮窗顶栏：模式标题 + 场景一句话说明 + Token 估算 */}
          <div
            style={{
              padding: '8px 11px',
              borderBottom: `1px solid ${border}`,
              backgroundColor: isDark ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.02)',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                <Sparkles size={11} style={{ color: muted, flexShrink: 0 }} />
                <span style={{ fontSize: '11px', fontWeight: 600, color: text, whiteSpace: 'nowrap' }}>
                  {t.aiPreviewHeader}
                </span>
                <span
                  style={{
                    padding: '1px 5px',
                    borderRadius: '4px',
                    backgroundColor: surface,
                    border: `1px solid ${border}`,
                    fontSize: '10px',
                    fontWeight: 600,
                    color: text,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {previewModeMeta.title}
                </span>
                {effectivePreviewMode === 'fix' && editCount > 0 && (
                  <span
                    style={{
                      padding: '1px 5px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(16, 185, 129, 0.16)',
                      color: isDark ? '#34d399' : '#059669',
                      fontFamily: 'ui-monospace, monospace',
                      fontSize: '9.5px',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    +{editCount} Diff
                  </span>
                )}
              </div>
              <span
                style={{
                  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                  fontSize: '10px',
                  color: muted,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                ~{previewTokens} tokens
              </span>
            </div>
            <div style={{ fontSize: '10px', color: muted, lineHeight: 1.35 }}>
              {previewModeMeta.desc}
            </div>
          </div>

          <PromptPreviewBody prompt={previewPrompt} theme={theme} maxHeight={268} />

          <div
            style={{
              padding: '6px 11px',
              borderTop: `1px solid ${border}`,
              backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.015)',
              fontSize: '10px',
              color: muted,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {t.aiPreviewFooter}
            </span>
            <span style={{ fontFamily: 'ui-monospace, monospace', flexShrink: 0 }}>
              {locale === 'zh' ? '中文' : 'EN'}
            </span>
          </div>
        </div>
      )}
    </>
  )
}
