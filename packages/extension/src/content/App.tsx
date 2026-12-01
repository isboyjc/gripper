import { useEffect, useCallback, useState, useRef } from 'react'
import { Toolbar } from './ui/Toolbar'
import { ElementHighlight } from './ui/ElementHighlight'
import { Eyedropper } from './ui/Eyedropper'
import { InspectAll } from './ui/InspectAll'
import { GridFlexVisualizer } from './ui/GridFlexVisualizer'
import { ElementSearch } from './ui/ElementSearch'
import { QuickInspectorCard } from './ui/QuickInspectorCard'
import { BreadcrumbHud } from './ui/BreadcrumbHud'
import { RegionCapture } from './ui/RegionCapture'
import { DesignOverlay } from './ui/DesignOverlay'
import { RulerGuides } from './ui/RulerGuides'
import { A11yOverlay } from './ui/A11yOverlay'
import { ShortcutsModal } from './ui/ShortcutsModal'
import { Toast, type ToastPayload } from './ui/Toast'
import { useToolbarStore, getActualTheme } from '@/stores/toolbarStore'
import { useScreenshotStore } from '@/stores/screenshotStore'
import { getMessages } from '@/i18n'
import { analyzeElement } from '@/lib/domAnalyzer'
import { buildAIContextPrompt } from '@/lib/aiContext'
import { scanPageDesignSystem } from '@/lib/designSystem'
import { scanPageA11y } from '@/lib/a11yAuditor'
import { captureFullPage } from '@/lib/fullPageCapture'
import { copyTextToClipboard } from '@/lib/clipboard'
import {
  deepElementFromPoint,
  getDeepEventTarget,
  getLogicalChildren,
  getLogicalParent,
  queryAllDeep,
} from '@/lib/shadowDom'
import type { A11yIssue, AIPromptMode, PickedColorEntry, SelectedElementInfo } from '@/types'

interface AppProps {
  shadowRoot: ShadowRoot
}

const LOGO_SVG_PATH =
  'M.975 7q0-2.5 1.763-4.262T7 .974V3Q5.35 3 4.175 4.175T3 7zM5.3 18.725Q3.025 16.45 3.025 13.25T5.3 7.775L7.05 6l.3.3q.725.725.725 1.762T7.35 9.826l-.35.35q-.3.3-.3.713t.3.712l.9.9q.65.65.65 1.575T7.9 15.65l1.075 1.075q1.1-1.1 1.1-2.637T8.95 11.425l-.55-.55q.65-.65.925-1.463T9.55 7.75l4.475-4.475q.3-.3.713-.3t.712.3t.3.712t-.3.713l-4.675 4.675l1.05 1.05l6.025-6q.3-.3.7-.3t.7.3t.3.7t-.3.7l-6 6.025l1.05 1.05l5.3-5.3q.3-.3.713-.3t.712.3t.3.713t-.3.712l-5.3 5.3l1.05 1.05l4.05-4.05q.3-.3.713-.3t.712.3t.3.713t-.3.712l-6 5.975Q13.975 21 10.775 21T5.3 18.725m11.7 4.3V21q1.65 0 2.825-1.175T21 17h2.025q0 2.5-1.763 4.263T17 23.025'

const WATERMARK_HEIGHT = 56
const MAX_EXPORT_CANVAS_HEIGHT = 16000

function drawWatermarkBar(
  ctx: CanvasRenderingContext2D,
  width: number,
  y0: number,
  theme: 'light' | 'dark',
  locale: 'en' | 'zh',
  capturedByText: string,
  includeTimestamp: boolean
) {
  const colors =
    theme === 'dark'
      ? {
          start: '#18181b',
          end: '#09090b',
          border: '#27272a',
          logo: '#ffffff',
          brand: '#fafafa',
          caption: '#a1a1aa',
          time: '#71717a',
        }
      : {
          start: '#fafafa',
          end: '#f4f4f5',
          border: '#e4e4e7',
          logo: '#09090b',
          brand: '#09090b',
          caption: '#52525b',
          time: '#71717a',
        }

  const grad = ctx.createLinearGradient(0, y0, 0, y0 + WATERMARK_HEIGHT)
  grad.addColorStop(0, colors.start)
  grad.addColorStop(1, colors.end)
  ctx.fillStyle = grad
  ctx.fillRect(0, y0, width, WATERMARK_HEIGHT)

  ctx.strokeStyle = colors.border
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, y0)
  ctx.lineTo(width, y0)
  ctx.stroke()

  const logoSize = 22
  const logoX = 18
  const logoY = y0 + (WATERMARK_HEIGHT - logoSize) / 2
  ctx.save()
  ctx.translate(logoX, logoY)
  ctx.scale(logoSize / 24, logoSize / 24)
  ctx.fillStyle = colors.logo
  ctx.fill(new Path2D(LOGO_SVG_PATH))
  ctx.restore()

  const textX = logoX + logoSize + 10
  const textY = y0 + WATERMARK_HEIGHT / 2
  ctx.font = 'bold 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = colors.brand
  ctx.textBaseline = 'middle'
  ctx.fillText('Gripper', textX, textY - 7)

  ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = colors.caption
  ctx.fillText(capturedByText, textX, textY + 9)

  if (includeTimestamp && width >= 260) {
    const ts = new Date().toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    ctx.font = '11px ui-monospace, SFMono-Regular, monospace'
    ctx.fillStyle = colors.time
    ctx.textAlign = 'right'
    ctx.fillText(ts, width - 18, textY)
    ctx.textAlign = 'left'
  }
}

function buildScreenshotFilename(prefix: string): string {
  const host = (window.location.hostname || 'page').replace(/[^a-z0-9.-]/gi, '-')
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  return `gripper-${prefix}-${host}-${stamp}.png`
}

export function App({ shadowRoot }: AppProps) {
  const {
    isEnabled,
    theme,
    locale,
    showQuickCard,
    setEnabled,
    setTheme,
    setLocale,
    setShowQuickCard,
    setSidePanelOpen,
  } = useToolbarStore()
  const screenshotSettings = useScreenshotStore()
  const actualTheme = getActualTheme(theme)
  const t = getMessages(locale)

  const [selectedElement, setSelectedElement] = useState<Element | null>(null)
  const [selectedInfo, setSelectedInfo] = useState<SelectedElementInfo | null>(null)
  const [selectedAnchorRect, setSelectedAnchorRect] = useState<DOMRect | null>(null)
  const [hasHistoryChild, setHasHistoryChild] = useState(false)
  const [hoveredElement, setHoveredElement] = useState<Element | null>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [isInspectorActive, setIsInspectorActive] = useState(true)
  const [isEyedropperActive, setIsEyedropperActive] = useState(false)
  const [isInspectAllActive, setIsInspectAllActive] = useState(false)
  const [isLayoutVisualizerActive, setIsLayoutVisualizerActive] = useState(false)
  const [isRulerGuidesActive, setIsRulerGuidesActive] = useState(false)
  const [isDesignOverlayActive, setIsDesignOverlayActive] = useState(false)
  const [a11yIssues, setA11yIssues] = useState<A11yIssue[]>([])
  const [showA11yPins, setShowA11yPins] = useState(false)
  const [isSearchActive, setIsSearchActive] = useState(false)
  const [isRegionCaptureActive, setIsRegionCaptureActive] = useState(false)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const [isQuickCardDismissed, setIsQuickCardDismissed] = useState(false)
  const [isCapturing, setIsCapturing] = useState(false)
  const [shutterFlash, setShutterFlash] = useState(false)
  const [toast, setToast] = useState<ToastPayload | null>(null)
  const [aiMode, setAiMode] = useState<AIPromptMode>('replicate')
  const [selectedLiveEdits, setSelectedLiveEdits] = useState<Record<string, string> | undefined>(
    undefined
  )
  const [showBreadcrumbHud, setShowBreadcrumbHud] = useState(false)

  const elementPathRef = useRef<Element[]>([])
  const pathIndexRef = useRef<number>(-1)
  const hoveredElementRef = useRef<Element | null>(null)
  const selectedElementRef = useRef<Element | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const locateShowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const locateClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastWheelStepRef = useRef<number>(0)
  const fullCaptureAbortRef = useRef<AbortController | null>(null)
  const originalInlineStylesRef = useRef<WeakMap<HTMLElement, Map<string, string>>>(new WeakMap())
  const liveEditsRef = useRef<WeakMap<Element, Record<string, string>>>(new WeakMap())

  const clearPendingTimers = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
    if (hudTimerRef.current) {
      clearTimeout(hudTimerRef.current)
      hudTimerRef.current = null
    }
    if (locateShowTimerRef.current) {
      clearTimeout(locateShowTimerRef.current)
      locateShowTimerRef.current = null
    }
    if (locateClearTimerRef.current) {
      clearTimeout(locateClearTimerRef.current)
      locateClearTimerRef.current = null
    }
  }, [])

  // 卸载或扩展被外部关闭时确保中止长截图并清理全部定时器
  useEffect(() => {
    if (!isEnabled) {
      fullCaptureAbortRef.current?.abort()
      clearPendingTimers()
    }
  }, [isEnabled, clearPendingTimers])

  useEffect(() => {
    return () => {
      fullCaptureAbortRef.current?.abort()
      clearPendingTimers()
    }
  }, [clearPendingTimers])

  // 滚动/缩放时 rAF 同步选中元素的锚点矩形，确保未固定速查卡丝滑跟随元素
  useEffect(() => {
    if (!isEnabled || !selectedElement || !showQuickCard || isQuickCardDismissed) return
    let raf: number | null = null
    const syncAnchor = () => {
      if (raf !== null) return
      raf = window.requestAnimationFrame(() => {
        raf = null
        if (!selectedElement.isConnected) return
        setSelectedAnchorRect(selectedElement.getBoundingClientRect())
      })
    }
    window.addEventListener('scroll', syncAnchor, { capture: true, passive: true })
    window.addEventListener('resize', syncAnchor, { passive: true })
    return () => {
      window.removeEventListener('scroll', syncAnchor, true)
      window.removeEventListener('resize', syncAnchor)
      if (raf !== null) window.cancelAnimationFrame(raf)
    }
  }, [isEnabled, selectedElement, showQuickCard, isQuickCardDismissed])

  const showToast = useCallback(
    (payload: Omit<ToastPayload, 'id'>, durationMs = 2600) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
      setToast({ ...payload, id: Date.now() })
      if (durationMs > 0) {
        toastTimerRef.current = setTimeout(() => {
          setToast(null)
          toastTimerRef.current = null
        }, durationMs)
      }
    },
    []
  )

  const flashBreadcrumbHud = useCallback((durationMs = 2600) => {
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current)
    setShowBreadcrumbHud(true)
    hudTimerRef.current = setTimeout(() => {
      setShowBreadcrumbHud(false)
      hudTimerRef.current = null
    }, durationMs)
  }, [])

  const handleBreadcrumbHoverChange = useCallback((hovering: boolean) => {
    if (hovering) {
      if (hudTimerRef.current) {
        clearTimeout(hudTimerRef.current)
        hudTimerRef.current = null
      }
    } else {
      hudTimerRef.current = setTimeout(() => {
        setShowBreadcrumbHud(false)
        hudTimerRef.current = null
      }, 1200)
    }
  }, [])

  // 同步 refs 供 wheel / keyboard 高频事件无闭包滞后读取
  useEffect(() => {
    hoveredElementRef.current = hoveredElement
  }, [hoveredElement])

  useEffect(() => {
    selectedElementRef.current = selectedElement
  }, [selectedElement])

  useEffect(() => {
    chrome.storage.local.get(['theme', 'locale', 'showQuickCard'], (result) => {
      const storedTheme = result.theme as string
      const storedLocale = result.locale as string
      if (storedTheme && ['light', 'dark', 'system'].includes(storedTheme)) {
        setTheme(storedTheme as 'light' | 'dark' | 'system')
      }
      if (storedLocale && ['en', 'zh'].includes(storedLocale)) {
        setLocale(storedLocale as 'en' | 'zh')
      }
      if (typeof result.showQuickCard === 'boolean') {
        setShowQuickCard(result.showQuickCard)
      }
    })
  }, [setTheme, setLocale, setShowQuickCard])

  useEffect(() => {
    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName !== 'local') return
      if (changes['gripper-screenshot-settings']) {
        try {
          const newValue = changes['gripper-screenshot-settings'].newValue
          if (typeof newValue === 'string') {
            const parsed = JSON.parse(newValue) as {
              state?: {
                showWatermark: boolean
                includeTimestamp: boolean
                expandCaptureArea: boolean
                showGridOverlay: boolean
              }
            }
            if (parsed?.state) {
              const currentState = useScreenshotStore.getState()
              const { showWatermark, includeTimestamp, expandCaptureArea, showGridOverlay } =
                parsed.state
              if (currentState.showWatermark !== showWatermark) currentState.setShowWatermark(showWatermark)
              if (currentState.includeTimestamp !== includeTimestamp) currentState.setIncludeTimestamp(includeTimestamp)
              if (currentState.expandCaptureArea !== expandCaptureArea) currentState.setExpandCaptureArea(expandCaptureArea)
              if (currentState.showGridOverlay !== showGridOverlay) currentState.setShowGridOverlay(showGridOverlay)
            }
          }
        } catch (error) {
          console.error('[Gripper] Failed to parse screenshot settings:', error)
        }
      }
    }

    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => chrome.storage.onChanged.removeListener(handleStorageChange)
  }, [])

  useEffect(() => {
    const container = shadowRoot.querySelector('.gripper-container')
    if (container) container.setAttribute('data-theme', actualTheme)
  }, [actualTheme, shadowRoot])

  const sendElementInfo = useCallback((element: Element) => {
    const info = analyzeElement(element)
    setSelectedInfo(info)
    setSelectedAnchorRect(element.getBoundingClientRect())
    setSelectedLiveEdits(liveEditsRef.current.get(element))
    chrome.runtime.sendMessage({ type: 'ELEMENT_SELECTED', payload: info }).catch(() => {})
  }, [])

  const sendDefaultHtmlInfo = useCallback(() => {
    const htmlInfo = analyzeElement(document.documentElement)
    chrome.runtime.sendMessage({ type: 'ELEMENT_SELECTED', payload: htmlInfo }).catch(() => {})
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedElement(null)
    setSelectedInfo(null)
    setSelectedAnchorRect(null)
    setSelectedLiveEdits(undefined)
    setHoveredElement(null)
    setHasHistoryChild(false)
    setShowBreadcrumbHud(false)
    elementPathRef.current = []
    pathIndexRef.current = -1
  }, [])

  const resetLocalModes = useCallback(() => {
    fullCaptureAbortRef.current?.abort()
    clearPendingTimers()
    clearSelection()
    setIsPaused(false)
    setIsEyedropperActive(false)
    setIsInspectAllActive(false)
    setIsLayoutVisualizerActive(false)
    setIsRulerGuidesActive(false)
    setIsDesignOverlayActive(false)
    setShowA11yPins(false)
    setA11yIssues([])
    setIsSearchActive(false)
    setIsRegionCaptureActive(false)
    setIsShortcutsOpen(false)
    setToast(null)
    setSidePanelOpen(false)
  }, [clearPendingTimers, clearSelection, setSidePanelOpen])

  const handleDisable = useCallback(async () => {
    resetLocalModes()

    try {
      await chrome.runtime.sendMessage({ type: 'DISABLE_EXTENSION' })
    } catch {
      // ignore
    }
    setEnabled(false)
  }, [resetLocalModes, setEnabled])

  // 选中元素（支持跨 Shadow DOM 构建完整逻辑路径）
  const selectElement = useCallback(
    (element: Element | null, isNavigation = false) => {
      if (element) {
        setSelectedElement(element)
        setIsQuickCardDismissed(false)
        sendElementInfo(element)

        if (!isNavigation) {
          const path: Element[] = []
          let current: Element | null = element
          while (current && current !== document.body && current !== document.documentElement) {
            path.unshift(current)
            current = getLogicalParent(current)
          }
          elementPathRef.current = path
          pathIndexRef.current = path.length - 1
          setHasHistoryChild(false)
        }
      } else {
        clearSelection()
      }
    },
    [sendElementInfo, clearSelection]
  )

  const selectParent = useCallback(() => {
    if (pathIndexRef.current > 0) {
      pathIndexRef.current--
      const parent = elementPathRef.current[pathIndexRef.current]
      if (parent) {
        setSelectedElement(parent)
        setIsQuickCardDismissed(false)
        setHasHistoryChild(pathIndexRef.current < elementPathRef.current.length - 1)
        sendElementInfo(parent)
        flashBreadcrumbHud()
      }
      return
    }
    const curr = selectedElementRef.current
    const parent = curr ? getLogicalParent(curr) : null
    if (parent && parent !== document.documentElement) {
      elementPathRef.current.unshift(parent)
      pathIndexRef.current = 0
      setSelectedElement(parent)
      setIsQuickCardDismissed(false)
      setHasHistoryChild(elementPathRef.current.length > 1)
      sendElementInfo(parent)
      flashBreadcrumbHud()
    }
  }, [sendElementInfo, flashBreadcrumbHud])

  const selectChild = useCallback(() => {
    if (pathIndexRef.current < elementPathRef.current.length - 1) {
      pathIndexRef.current++
      const child = elementPathRef.current[pathIndexRef.current]
      if (child) {
        setSelectedElement(child)
        setIsQuickCardDismissed(false)
        setHasHistoryChild(pathIndexRef.current < elementPathRef.current.length - 1)
        sendElementInfo(child)
        flashBreadcrumbHud()
      }
      return
    }
    const curr = selectedElementRef.current
    if (curr) {
      const children = getLogicalChildren(curr)
      if (children.length > 0) {
        selectElement(children[0], false)
        flashBreadcrumbHud()
      }
    }
  }, [sendElementInfo, selectElement, flashBreadcrumbHud])

  const selectAncestorByOffset = useCallback(
    (offset: number) => {
      let target: Element | null = selectedElementRef.current
      for (let i = 0; i < offset && target; i++) {
        target = getLogicalParent(target)
      }
      if (target && target !== document.documentElement) {
        selectElement(target, false)
        flashBreadcrumbHud()
      }
    },
    [selectElement, flashBreadcrumbHud]
  )

  const canSelectParent =
    !!selectedElement &&
    (() => {
      const p = getLogicalParent(selectedElement)
      return !!p && p !== document.documentElement
    })()

  const canSelectChild =
    !!selectedElement &&
    (hasHistoryChild || getLogicalChildren(selectedElement).length > 0)

  // 一键 Copy for AI（支持已选中元素或直接悬停按 Shift+A 瞬时抓包，自动融合框架源码坐标 + Live Edit Diff）
  const handleCopyForAi = useCallback(
    (modeOverride?: AIPromptMode) => {
      const targetEl = selectedElement ?? hoveredElementRef.current
      if (!targetEl) {
        showToast({ message: t.tips.noElementSelected }, 1600)
        return
      }
      const info =
        selectedElement && selectedInfo ? selectedInfo : analyzeElement(targetEl)
      const mode = modeOverride ?? aiMode
      const liveEdits = liveEditsRef.current.get(targetEl)
      const prompt = buildAIContextPrompt(info, mode, liveEdits, locale)
      void copyTextToClipboard(prompt)
      const suffix = info.frameworkInfo
        ? ` (<${info.frameworkInfo.componentName} />)`
        : ''
      showToast({ message: `${t.tips.aiContextCopied}${suffix}` })
    },
    [selectedInfo, selectedElement, aiMode, locale, showToast, t.tips]
  )

  const handleProgressiveEscape = useCallback(() => {
    if (fullCaptureAbortRef.current) {
      fullCaptureAbortRef.current.abort()
      return
    }
    if (isShortcutsOpen) {
      setIsShortcutsOpen(false)
      return
    }
    if (isRegionCaptureActive) {
      setIsRegionCaptureActive(false)
      setIsInspectorActive(true)
      return
    }
    if (isSearchActive) {
      setIsSearchActive(false)
      setIsInspectorActive(true)
      return
    }
    if (isEyedropperActive) {
      setIsEyedropperActive(false)
      setIsInspectorActive(true)
      return
    }
    if (isDesignOverlayActive) {
      setIsDesignOverlayActive(false)
      return
    }
    if (isRulerGuidesActive) {
      setIsRulerGuidesActive(false)
      return
    }
    if (showA11yPins) {
      setShowA11yPins(false)
      return
    }
    if (selectedElement) {
      clearSelection()
      sendDefaultHtmlInfo()
      showToast({ message: t.tips.escClearedSelection }, 1800)
      return
    }
    void handleDisable()
  }, [
    isShortcutsOpen,
    isRegionCaptureActive,
    isSearchActive,
    isEyedropperActive,
    isDesignOverlayActive,
    isRulerGuidesActive,
    showA11yPins,
    selectedElement,
    clearSelection,
    sendDefaultHtmlInfo,
    showToast,
    t.tips.escClearedSelection,
    handleDisable,
  ])

  const shouldInspect =
    isEnabled &&
    !isPaused &&
    !isEyedropperActive &&
    !isRegionCaptureActive &&
    !isShortcutsOpen &&
    isInspectorActive

  // 开放 Shadow DOM 穿透审查 + Alt+滚轮丝滑穿梭父/子层级
  useEffect(() => {
    if (!shouldInspect) return

    const handleMouseOver = (e: MouseEvent) => {
      const target = getDeepEventTarget(e)
      setHoveredElement(target)
    }

    const handleMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) setHoveredElement(null)
    }

    const suppressPointer = (e: Event) => {
      const target = getDeepEventTarget(e)
      if (!target) return
      e.preventDefault()
      e.stopPropagation()
    }

    const handleClick = (e: MouseEvent) => {
      const target = getDeepEventTarget(e)
      if (!target) return
      e.preventDefault()
      e.stopPropagation()
      selectElement(target, false)
    }

    // Alt + 滚轮穿梭父/子层级（110ms 防抖冷却，完美适配 MacBook 触控板惯性滚动）
    const handleWheel = (e: WheelEvent) => {
      if (!e.altKey) return
      e.preventDefault()
      e.stopPropagation()

      if (Math.abs(e.deltaY) < 8) return
      const now = Date.now()
      if (now - lastWheelStepRef.current < 110) return
      lastWheelStepRef.current = now

      // 若尚未锁定元素，自动以当前悬停或光标处最深元素为起点
      if (!selectedElementRef.current) {
        const seed = hoveredElementRef.current || deepElementFromPoint(e.clientX, e.clientY)
        if (!seed) return
        selectElement(seed, false)
        flashBreadcrumbHud()
        return
      }

      if (e.deltaY < 0) {
        selectParent()
      } else {
        selectChild()
      }
    }

    document.addEventListener('mouseover', handleMouseOver, true)
    document.addEventListener('mouseout', handleMouseOut, true)
    document.addEventListener('pointerdown', suppressPointer, true)
    document.addEventListener('mousedown', suppressPointer, true)
    document.addEventListener('click', handleClick, true)
    window.addEventListener('wheel', handleWheel, { capture: true, passive: false })

    return () => {
      document.removeEventListener('mouseover', handleMouseOver, true)
      document.removeEventListener('mouseout', handleMouseOut, true)
      document.removeEventListener('pointerdown', suppressPointer, true)
      document.removeEventListener('mousedown', suppressPointer, true)
      document.removeEventListener('click', handleClick, true)
      window.removeEventListener('wheel', handleWheel, { capture: true })
      setHoveredElement(null)
    }
  }, [shouldInspect, selectElement, selectParent, selectChild, flashBreadcrumbHud])

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => {
      if (!prev) clearSelection()
      return !prev
    })
  }, [clearSelection])

  const handleToggleInspector = useCallback(() => {
    if (isInspectorActive) {
      setIsInspectorActive(false)
      clearSelection()
      sendDefaultHtmlInfo()
    } else {
      setIsInspectorActive(true)
      setIsInspectAllActive(false)
      setIsSearchActive(false)
      setIsEyedropperActive(false)
      setIsRegionCaptureActive(false)
    }
  }, [isInspectorActive, clearSelection, sendDefaultHtmlInfo])

  const handleToggleEyedropper = useCallback(() => {
    if (isEyedropperActive) {
      setIsEyedropperActive(false)
      setIsInspectorActive(true)
    } else {
      setIsEyedropperActive(true)
      setIsInspectorActive(false)
      setIsInspectAllActive(false)
      setIsSearchActive(false)
      setIsRegionCaptureActive(false)
      clearSelection()
    }
  }, [isEyedropperActive, clearSelection])

  const handleColorPick = useCallback(
    (formattedColor: string, entry: PickedColorEntry) => {
      setIsEyedropperActive(false)
      setIsInspectorActive(true)
      showToast({
        message: `${t.tips.colorCopied}: ${formattedColor}`,
        colorSwatch: entry.hex,
      })
    },
    [showToast, t.tips.colorCopied]
  )

  const handleToggleInspectAll = useCallback(() => {
    if (isInspectAllActive) {
      setIsInspectAllActive(false)
    } else {
      setIsInspectAllActive(true)
      setIsInspectorActive(false)
      setIsSearchActive(false)
      setIsEyedropperActive(false)
      setIsRegionCaptureActive(false)
      clearSelection()
      sendDefaultHtmlInfo()
    }
  }, [isInspectAllActive, clearSelection, sendDefaultHtmlInfo])

  const handleToggleLayoutVisualizer = useCallback(() => {
    setIsLayoutVisualizerActive((prev) => !prev)
  }, [])

  const handleToggleSearch = useCallback(() => {
    if (isSearchActive) {
      setIsSearchActive(false)
      sendDefaultHtmlInfo()
    } else {
      setIsSearchActive(true)
      setIsInspectorActive(false)
      setIsInspectAllActive(false)
      setIsEyedropperActive(false)
      setIsRegionCaptureActive(false)
      clearSelection()
    }
  }, [isSearchActive, clearSelection, sendDefaultHtmlInfo])

  const handleToggleRegionScreenshot = useCallback(() => {
    if (isRegionCaptureActive) {
      setIsRegionCaptureActive(false)
      setIsInspectorActive(true)
    } else {
      setIsRegionCaptureActive(true)
      setIsInspectorActive(false)
      setIsEyedropperActive(false)
      setIsSearchActive(false)
    }
  }, [isRegionCaptureActive])

  const handleCopyScreenshotImage = useCallback(async (dataUrl: string): Promise<boolean> => {
    try {
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      return true
    } catch (error) {
      console.error('[Gripper] Failed to copy image to clipboard:', error)
      return false
    }
  }, [])

  const handleDownloadScreenshotImage = useCallback((dataUrl: string, filename: string) => {
    chrome.runtime.sendMessage({
      type: 'DOWNLOAD_SCREENSHOT',
      payload: { dataUrl, filename },
    })
  }, [])

  const captureRectScreenshot = useCallback(
    async (
      customRect: { x: number; y: number; width: number; height: number } | null,
      kind: 'element' | 'region' | 'page'
    ) => {
      try {
        setIsCapturing(true)
        await new Promise((resolve) => window.requestAnimationFrame(() => setTimeout(resolve, 60)))

        const response = await new Promise<{ success?: boolean; dataUrl?: string; error?: string }>(
          (resolve) => {
            chrome.runtime.sendMessage(
              { type: 'TAKE_SCREENSHOT', payload: { rect: customRect } },
              resolve
            )
          }
        )

        setIsCapturing(false)

        if (!response?.success || !response.dataUrl) {
          console.error('[Gripper] Screenshot capture failed:', response?.error)
          showToast({ message: t.screenshot.captureFailed }, 2600)
          return
        }

        setShutterFlash(true)
        setTimeout(() => setShutterFlash(false), 260)

        const img = new Image()
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve()
          img.onerror = reject
          img.src = response.dataUrl!
        })

        const scaleX = img.naturalWidth / Math.max(1, window.innerWidth)
        const scaleY = img.naturalHeight / Math.max(1, window.innerHeight)
        const dpr = Math.max(scaleX, scaleY, window.devicePixelRatio || 1)

        let captureX = 0
        let captureY = 0
        let captureWidth = window.innerWidth
        let captureHeight = window.innerHeight

        if (customRect) {
          const clampedX = Math.max(0, customRect.x)
          const clampedY = Math.max(0, customRect.y)
          const clampedW = Math.min(window.innerWidth - clampedX, customRect.width - Math.max(0, -customRect.x))
          const clampedH = Math.min(window.innerHeight - clampedY, customRect.height - Math.max(0, -customRect.y))

          // 仅当目标仍在当前视口内可见时裁切，完全滚出视口则安全回退至当前视口全屏
          if (clampedW >= 4 && clampedH >= 4) {
            captureX = clampedX
            captureY = clampedY
            captureWidth = clampedW
            captureHeight = clampedH

            if (kind === 'element' && screenshotSettings.expandCaptureArea) {
              const padX = Math.max(36, customRect.width * 0.16)
              const padY = Math.max(36, customRect.height * 0.16)
              captureX = Math.max(0, clampedX - padX)
              captureY = Math.max(0, clampedY - padY)
              captureWidth = Math.min(window.innerWidth - captureX, clampedW + padX * 2)
              captureHeight = Math.min(window.innerHeight - captureY, clampedH + padY * 2)
            }
          }
        }

        const watermarkHeight = screenshotSettings.showWatermark ? WATERMARK_HEIGHT : 0
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(captureWidth * dpr))
        canvas.height = Math.max(1, Math.round((captureHeight + watermarkHeight) * dpr))
        const ctx = canvas.getContext('2d')

        let finalDataUrl = response.dataUrl

        if (ctx) {
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          ctx.scale(dpr, dpr)

          ctx.drawImage(
            img,
            captureX * scaleX,
            captureY * scaleY,
            captureWidth * scaleX,
            captureHeight * scaleY,
            0,
            0,
            captureWidth,
            captureHeight
          )

          if (screenshotSettings.showWatermark) {
            drawWatermarkBar(
              ctx,
              captureWidth,
              captureHeight,
              actualTheme,
              locale,
              t.screenshot.capturedBy,
              screenshotSettings.includeTimestamp
            )
          }

          finalDataUrl = canvas.toDataURL('image/png', 1.0)
        }

        const filename = buildScreenshotFilename(kind)

        showToast(
          {
            message: t.screenshot.capturedToast,
            screenshot: { dataUrl: finalDataUrl, filename },
          },
          10000
        )
      } catch (error) {
        setIsCapturing(false)
        console.error('[Gripper] Screenshot processing error:', error)
        showToast({ message: t.screenshot.captureFailed }, 2600)
      }
    },
    [screenshotSettings, actualTheme, t.screenshot, locale, showToast]
  )

  const handleScreenshot = useCallback(() => {
    const rect = selectedElement?.getBoundingClientRect()
    if (rect && rect.width > 0 && rect.height > 0) {
      void captureRectScreenshot(
        { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        'element'
      )
    } else {
      void captureRectScreenshot(null, 'page')
    }
  }, [selectedElement, captureRectScreenshot])

  const handleRegionCaptured = useCallback(
    (rect: { x: number; y: number; width: number; height: number }) => {
      setIsRegionCaptureActive(false)
      setIsInspectorActive(true)
      void captureRectScreenshot(rect, 'region')
    },
    [captureRectScreenshot]
  )

  // 整页滚动长截图（自动隐藏固定导航防重复 + Esc 随时中止 + 支持品牌水印）
  const handleFullPageScreenshot = useCallback(async () => {
    if (fullCaptureAbortRef.current) return
    const controller = new AbortController()
    fullCaptureAbortRef.current = controller

    const onEscAbort = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        controller.abort()
      }
    }
    window.addEventListener('keydown', onEscAbort, true)

    try {
      setIsCapturing(true)
      await new Promise((resolve) => window.requestAnimationFrame(() => setTimeout(resolve, 60)))

      const result = await captureFullPage({
        signal: controller.signal,
        captureViewport: () =>
          new Promise<string | null>((resolve) => {
            chrome.runtime.sendMessage(
              { type: 'TAKE_SCREENSHOT', payload: { rect: null } },
              (res?: { success?: boolean; dataUrl?: string }) => {
                resolve(res?.success && res.dataUrl ? res.dataUrl : null)
              }
            )
          }),
      })

      setIsCapturing(false)
      setShutterFlash(true)
      setTimeout(() => setShutterFlash(false), 260)

      let finalCanvas = result.canvas
      if (screenshotSettings.showWatermark) {
        const totalLogicalH = result.logicalHeight + WATERMARK_HEIGHT
        const exportDpr =
          totalLogicalH * result.dpr > MAX_EXPORT_CANVAS_HEIGHT
            ? MAX_EXPORT_CANVAS_HEIGHT / totalLogicalH
            : result.dpr
        const out = document.createElement('canvas')
        out.width = Math.max(1, Math.round(result.logicalWidth * exportDpr))
        out.height = Math.max(1, Math.round(totalLogicalH * exportDpr))
        const ctx = out.getContext('2d')
        if (ctx) {
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(
            result.canvas,
            0,
            0,
            result.canvas.width,
            result.canvas.height,
            0,
            0,
            out.width,
            Math.round(result.logicalHeight * exportDpr)
          )
          ctx.scale(exportDpr, exportDpr)
          drawWatermarkBar(
            ctx,
            result.logicalWidth,
            result.logicalHeight,
            actualTheme,
            locale,
            t.screenshot.capturedBy,
            screenshotSettings.includeTimestamp
          )
          finalCanvas = out
        }
      }

      const dataUrl = finalCanvas.toDataURL('image/png', 1.0)
      if (!dataUrl || dataUrl === 'data:,') {
        throw new Error('Canvas export exceeded browser limits')
      }
      const filename = buildScreenshotFilename('fullpage')
      const summary =
        locale === 'zh'
          ? `${t.screenshot.fullPageReady}（${result.slicesCaptured} 屏 · ${result.logicalWidth}×${result.logicalHeight}）`
          : `${t.screenshot.fullPageReady} (${result.slicesCaptured}× · ${result.logicalWidth}×${result.logicalHeight})`
      showToast(
        {
          message: summary,
          screenshot: { dataUrl, filename },
        },
        12000
      )
    } catch (error) {
      setIsCapturing(false)
      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast({ message: t.screenshot.fullPageCancelled }, 2000)
      } else {
        console.error('[Gripper] Full-page capture failed:', error)
        showToast({ message: t.screenshot.captureFailed }, 2600)
      }
    } finally {
      window.removeEventListener('keydown', onEscAbort, true)
      fullCaptureAbortRef.current = null
    }
  }, [screenshotSettings, actualTheme, t.screenshot, locale, showToast])

  const handleSearchSelect = useCallback(
    (element: Element) => {
      selectElement(element, false)
    },
    [selectElement]
  )

  const handleOpenSidePanel = useCallback(() => {
    chrome.runtime.sendMessage({ type: 'OPEN_SIDE_PANEL' }, (res) => {
      if (res?.success) setSidePanelOpen(true)
    })
  }, [setSidePanelOpen])

  // 监听来自 Popup / Background / SidePanel 的消息
  useEffect(() => {
    const handleMessage = (
      message: {
        type: string
        payload?: unknown
        selector?: string
        ancestorOffset?: number
        childIndex?: number
        property?: string
        value?: string
      },
      _sender: chrome.runtime.MessageSender,
      sendResponse: (response: unknown) => void
    ) => {
      switch (message.type) {
        case 'DISABLE_EXTENSION':
          // 响应来自 Popup 或 Alt+Shift+G 的外部关闭，彻底清理本地全部瞬态模式（由 content/index.tsx 返回 sendResponse）
          resetLocalModes()
          return false
        case 'LOCALE_CHANGED':
          if (message.payload && typeof message.payload === 'object' && 'locale' in message.payload) {
            setLocale((message.payload as { locale: 'en' | 'zh' }).locale)
          }
          sendResponse({ success: true })
          return false
        case 'THEME_CHANGED':
          if (message.payload && typeof message.payload === 'object' && 'theme' in message.payload) {
            setTheme((message.payload as { theme: 'light' | 'dark' | 'system' }).theme)
          }
          sendResponse({ success: true })
          return false
        case 'QUICK_CARD_CHANGED':
          if (
            message.payload &&
            typeof message.payload === 'object' &&
            'showQuickCard' in message.payload
          ) {
            setShowQuickCard((message.payload as { showQuickCard: boolean }).showQuickCard)
          }
          sendResponse({ success: true })
          return false
        case 'SELECT_PARENT':
          selectParent()
          sendResponse({ success: true })
          return false
        case 'SELECT_CHILD':
          selectChild()
          sendResponse({ success: true })
          return false
        case 'SELECT_ANCESTOR':
          selectAncestorByOffset(message.ancestorOffset ?? 1)
          sendResponse({ success: true })
          return false
        case 'SELECT_CHILD_AT': {
          const curr = selectedElementRef.current
          if (curr) {
            const logicalChildren = getLogicalChildren(curr)
            const child = logicalChildren[message.childIndex ?? 0]
            if (child) {
              selectElement(child, false)
              flashBreadcrumbHud()
            }
          }
          sendResponse({ success: true })
          return false
        }
        case 'APPLY_INLINE_STYLE': {
          const curr = selectedElementRef.current
          if (curr && curr instanceof HTMLElement && message.property) {
            let origMap = originalInlineStylesRef.current.get(curr)
            if (!origMap) {
              origMap = new Map()
              originalInlineStylesRef.current.set(curr, origMap)
            }
            if (!origMap.has(message.property)) {
              origMap.set(message.property, curr.style.getPropertyValue(message.property))
            }
            curr.style.setProperty(message.property, message.value || '')
            const nextEdits = { ...(liveEditsRef.current.get(curr) || {}), [message.property]: message.value || '' }
            liveEditsRef.current.set(curr, nextEdits)
            sendElementInfo(curr)
          }
          sendResponse({ success: true })
          return false
        }
        case 'RESET_INLINE_STYLES': {
          const curr = selectedElementRef.current
          if (curr && curr instanceof HTMLElement) {
            const origMap = originalInlineStylesRef.current.get(curr)
            if (origMap) {
              origMap.forEach((origVal, prop) => {
                if (origVal) curr.style.setProperty(prop, origVal)
                else curr.style.removeProperty(prop)
              })
              originalInlineStylesRef.current.delete(curr)
              liveEditsRef.current.delete(curr)
              sendElementInfo(curr)
            }
          }
          sendResponse({ success: true })
          return false
        }
        case 'SCAN_DESIGN_SYSTEM': {
          const report = scanPageDesignSystem()
          chrome.runtime.sendMessage({ type: 'DESIGN_SYSTEM_SCANNED', payload: report }).catch(() => {})
          sendResponse({ success: true, data: report })
          return false
        }
        case 'SCAN_A11Y': {
          const report = scanPageA11y()
          setA11yIssues(report.issues)
          chrome.runtime.sendMessage({ type: 'A11Y_SCANNED', payload: report }).catch(() => {})
          sendResponse({ success: true, data: report })
          return false
        }
        case 'TOGGLE_A11Y_PINS': {
          const visible = Boolean(
            message.payload &&
              typeof message.payload === 'object' &&
              'visible' in message.payload &&
              (message.payload as { visible: boolean }).visible
          )
          if (visible && a11yIssues.length === 0) {
            const report = scanPageA11y()
            setA11yIssues(report.issues)
          }
          setShowA11yPins(visible)
          sendResponse({ success: true })
          return false
        }
        case 'GET_HTML_ELEMENT_INFO': {
          sendDefaultHtmlInfo()
          sendResponse({ success: true })
          return false
        }
        case 'CLEAR_SELECTION': {
          clearSelection()
          sendDefaultHtmlInfo()
          sendResponse({ success: true })
          return false
        }
        case 'LOCATE_ELEMENT': {
          if (message.selector) {
            try {
              let element = document.querySelector(message.selector)
              if (!element) {
                const deep = queryAllDeep(document, 1800)
                element = deep.find((el) => {
                  try {
                    return el.matches(message.selector!)
                  } catch {
                    return false
                  }
                }) || null
              }
              if (element) {
                if (locateShowTimerRef.current) clearTimeout(locateShowTimerRef.current)
                if (locateClearTimerRef.current) clearTimeout(locateClearTimerRef.current)
                element.scrollIntoView({ behavior: 'smooth', block: 'center' })
                locateShowTimerRef.current = setTimeout(() => {
                  locateShowTimerRef.current = null
                  setHoveredElement(element)
                  locateClearTimerRef.current = setTimeout(() => {
                    locateClearTimerRef.current = null
                    setHoveredElement(null)
                  }, 2600)
                }, 400)
                sendResponse({ success: true })
              } else {
                sendResponse({ success: false, error: 'Element not found' })
              }
            } catch (error) {
              sendResponse({ success: false, error: String(error) })
            }
          } else {
            sendResponse({ success: false, error: 'No selector provided' })
          }
          return false
        }
        default:
          return false
      }
    }

    chrome.runtime.onMessage.addListener(handleMessage)
    return () => chrome.runtime.onMessage.removeListener(handleMessage)
  }, [
    selectParent,
    selectChild,
    selectAncestorByOffset,
    selectElement,
    sendElementInfo,
    sendDefaultHtmlInfo,
    clearSelection,
    flashBreadcrumbHud,
    resetLocalModes,
    a11yIssues.length,
    setLocale,
    setTheme,
    setShowQuickCard,
  ])

  if (!isEnabled) return null

  const hideOverlaysDuringCapture = isCapturing && !screenshotSettings.showGridOverlay

  return (
    <>
      {shutterFlash && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: '#ffffff',
            pointerEvents: 'none',
            zIndex: 2147483647,
            animation: 'gripper-shutter 240ms ease-out forwards',
          }}
        />
      )}

      {!isCapturing && (
        <Toolbar
          theme={actualTheme}
          t={t.toolbar}
          onDisable={() => void handleDisable()}
          onProgressiveEscape={handleProgressiveEscape}
          onSelectParent={selectParent}
          onSelectChild={selectChild}
          hasSelectedElement={Boolean(selectedElement)}
          canSelectParent={canSelectParent}
          canSelectChild={canSelectChild}
          isPaused={isPaused}
          onTogglePause={handleTogglePause}
          onToggleInspector={handleToggleInspector}
          onToggleEyedropper={handleToggleEyedropper}
          onToggleInspectAll={handleToggleInspectAll}
          onToggleSearch={handleToggleSearch}
          onToggleLayoutVisualizer={handleToggleLayoutVisualizer}
          onScreenshot={handleScreenshot}
          onToggleRegionScreenshot={handleToggleRegionScreenshot}
          onFullPageScreenshot={() => void handleFullPageScreenshot()}
          onToggleRulerGuides={() => setIsRulerGuidesActive((prev) => !prev)}
          onToggleDesignOverlay={() => setIsDesignOverlayActive((prev) => !prev)}
          onToggleShortcuts={() => setIsShortcutsOpen((prev) => !prev)}
          onCopyForAi={() => handleCopyForAi()}
          isInspectorActive={isInspectorActive}
          isEyedropperActive={isEyedropperActive}
          isInspectAllActive={isInspectAllActive}
          isSearchActive={isSearchActive}
          isLayoutVisualizerActive={isLayoutVisualizerActive}
          isRegionScreenshotActive={isRegionCaptureActive}
          isRulerGuidesActive={isRulerGuidesActive}
          isDesignOverlayActive={isDesignOverlayActive}
          isShortcutsOpen={isShortcutsOpen}
        />
      )}

      {!isPaused &&
        !isEyedropperActive &&
        !isSearchActive &&
        !isRegionCaptureActive &&
        !hideOverlaysDuringCapture && (
          <ElementHighlight hoveredElement={hoveredElement} selectedElement={selectedElement} />
        )}

      {/* Alt + 滚轮 / ↑↓ 实时层级面包屑 HUD */}
      {!isCapturing && !isSearchActive && (
        <BreadcrumbHud
          visible={showBreadcrumbHud}
          elementInfo={selectedInfo}
          theme={actualTheme}
          onSelectAncestor={selectAncestorByOffset}
          onHoverChange={handleBreadcrumbHoverChange}
        />
      )}

      {/* Figma 级悬浮速查卡（含 Copy for AI & 框架组件识别） */}
      {!isCapturing &&
        showQuickCard &&
        !isQuickCardDismissed &&
        !isPaused &&
        !isEyedropperActive &&
        !isRegionCaptureActive &&
        !isShortcutsOpen &&
        selectedElement &&
        selectedInfo && (
          <QuickInspectorCard
            elementInfo={selectedInfo}
            anchorRect={selectedAnchorRect}
            theme={actualTheme}
            locale={locale}
            liveEdits={selectedLiveEdits}
            aiMode={aiMode}
            onAiModeChange={setAiMode}
            onCopyForAi={handleCopyForAi}
            t={t.quickCard}
            onClose={() => setIsQuickCardDismissed(true)}
            onOpenSidePanel={handleOpenSidePanel}
            onScreenshot={handleScreenshot}
            onCopySuccess={(msg, swatch) => showToast({ message: msg, colorSwatch: swatch })}
          />
        )}

      <Eyedropper
        isActive={isEyedropperActive && !isCapturing}
        t={t.tips}
        onColorPick={handleColorPick}
        onClose={() => {
          setIsEyedropperActive(false)
          setIsInspectorActive(true)
        }}
      />

      <InspectAll isActive={isInspectAllActive && !hideOverlaysDuringCapture} />
      <GridFlexVisualizer isActive={isLayoutVisualizerActive && !hideOverlaysDuringCapture} />

      <RulerGuides
        isActive={isRulerGuidesActive && !isCapturing}
        theme={actualTheme}
        selectedElement={selectedElement}
        t={t.ruler}
      />

      <DesignOverlay
        isActive={isDesignOverlayActive && !isCapturing}
        theme={actualTheme}
        selectedElement={selectedElement}
        t={t.designOverlay}
        onClose={() => setIsDesignOverlayActive(false)}
      />

      <A11yOverlay
        visible={showA11yPins && !isCapturing}
        issues={a11yIssues}
        onSelectElement={(el) => selectElement(el, false)}
      />

      <ElementSearch
        isActive={isSearchActive && !isCapturing}
        onClose={() => {
          setIsSearchActive(false)
          setIsInspectorActive(true)
        }}
        onSelectElement={handleSearchSelect}
        theme={actualTheme}
        locale={locale}
      />

      <RegionCapture
        isActive={isRegionCaptureActive && !isCapturing}
        hint={t.screenshot.regionHint}
        onCapture={handleRegionCaptured}
        onCancel={() => {
          setIsRegionCaptureActive(false)
          setIsInspectorActive(true)
        }}
      />

      <ShortcutsModal
        isOpen={isShortcutsOpen}
        theme={actualTheme}
        t={t}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {!isCapturing && (
        <Toast
          toast={toast}
          theme={actualTheme}
          t={t.screenshot}
          onDismiss={() => setToast(null)}
          onCopyImage={handleCopyScreenshotImage}
          onDownloadImage={handleDownloadScreenshotImage}
        />
      )}
    </>
  )
}
