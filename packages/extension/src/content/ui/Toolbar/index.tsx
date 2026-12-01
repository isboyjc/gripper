import { useCallback, useEffect, useRef, useState } from 'react'
import { Minus, GripVertical } from 'lucide-react'
import { useToolbarStore } from '@/stores/toolbarStore'
import { tools, getToolsByGroup, getPausePlayIcon } from './tools'
import { ToolbarButton } from './ToolbarButton'
import { ToolbarDivider } from './ToolbarDivider'
import type { ToolId } from '@/types'
import type { I18nMessages } from '@/i18n'

interface ToolbarProps {
  theme: 'light' | 'dark'
  t: I18nMessages['toolbar']
  onDisable: () => void
  onProgressiveEscape: () => void
  onSelectParent: () => void
  onSelectChild: () => void
  hasSelectedElement: boolean
  canSelectParent: boolean
  canSelectChild: boolean
  isPaused: boolean
  onTogglePause: () => void
  onToggleInspector: () => void
  onToggleEyedropper: () => void
  onToggleInspectAll: () => void
  onToggleSearch: () => void
  onToggleLayoutVisualizer: () => void
  onScreenshot: () => void
  onToggleRegionScreenshot: () => void
  onFullPageScreenshot: () => void
  onToggleRulerGuides: () => void
  onToggleDesignOverlay: () => void
  onToggleShortcuts: () => void
  onCopyForAi: () => void
  isInspectorActive: boolean
  isEyedropperActive: boolean
  isInspectAllActive: boolean
  isSearchActive: boolean
  isLayoutVisualizerActive: boolean
  isRegionScreenshotActive: boolean
  isRulerGuidesActive: boolean
  isDesignOverlayActive: boolean
  isShortcutsOpen: boolean
}

export function Toolbar({
  theme,
  t,
  onDisable,
  onProgressiveEscape,
  onSelectParent,
  onSelectChild,
  hasSelectedElement,
  canSelectParent,
  canSelectChild,
  isPaused,
  onTogglePause,
  onToggleInspector,
  onToggleEyedropper,
  onToggleInspectAll,
  onToggleSearch,
  onToggleLayoutVisualizer,
  onScreenshot,
  onToggleRegionScreenshot,
  onFullPageScreenshot,
  onToggleRulerGuides,
  onToggleDesignOverlay,
  onToggleShortcuts,
  onCopyForAi,
  isInspectorActive,
  isEyedropperActive,
  isInspectAllActive,
  isSearchActive,
  isLayoutVisualizerActive,
  isRegionScreenshotActive,
  isRulerGuidesActive,
  isDesignOverlayActive,
  isShortcutsOpen,
}: ToolbarProps) {
  const { activeTools, toggleTool, isMinimized, setMinimized, setSidePanelOpen } = useToolbarStore()
  const isDark = theme === 'dark'

  // 支持自由拖拽停靠（双击手柄回正到底部居中）
  const [customPos, setCustomPos] = useState<{ x: number; y: number } | null>(null)
  const dockRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  )
  const dragCleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.()
      dragCleanupRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!customPos) return
    const onResize = () => {
      const width = dockRef.current?.offsetWidth ?? 520
      const height = dockRef.current?.offsetHeight ?? 44
      setCustomPos((prev) =>
        prev
          ? {
              x: Math.min(Math.max(8, prev.x), Math.max(8, window.innerWidth - width - 8)),
              y: Math.min(Math.max(8, prev.y), Math.max(8, window.innerHeight - height - 8)),
            }
          : null
      )
    }
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [customPos])

  const handleGripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    const rect = dockRef.current?.getBoundingClientRect()
    if (!rect) return
    dragCleanupRef.current?.()
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
    }

    const handleMove = (ev: PointerEvent) => {
      if (!dragRef.current || !dockRef.current) return
      const width = dockRef.current.offsetWidth
      const height = dockRef.current.offsetHeight
      const nextX = Math.min(
        Math.max(8, dragRef.current.origX + (ev.clientX - dragRef.current.startX)),
        Math.max(8, window.innerWidth - width - 8)
      )
      const nextY = Math.min(
        Math.max(8, dragRef.current.origY + (ev.clientY - dragRef.current.startY)),
        Math.max(8, window.innerHeight - height - 8)
      )
      setCustomPos({ x: nextX, y: nextY })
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

  const tooltipPlacement: 'top' | 'bottom' =
    customPos && customPos.y < 80 ? 'bottom' : 'top'

  const getToolbarStyle = (): React.CSSProperties => ({
    position: 'fixed',
    ...(customPos
      ? { left: `${customPos.x}px`, top: `${customPos.y}px` }
      : { bottom: '12px', left: '50%', transform: 'translateX(-50%)' }),
    zIndex: 2147483647,
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
    padding: '5px 8px 5px 4px',
    maxWidth: 'calc(100vw - 16px)',
    overflow: 'visible',
    backgroundColor: isDark ? 'rgba(20, 20, 24, 0.96)' : 'rgba(255, 255, 255, 0.97)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: `1px solid ${isDark ? 'rgba(63, 63, 70, 0.7)' : 'rgba(228, 228, 231, 0.9)'}`,
    borderRadius: '11px',
    boxShadow: isDark
      ? '0 10px 34px -8px rgba(0, 0, 0, 0.65)'
      : '0 10px 34px -8px rgba(0, 0, 0, 0.16)',
    isolation: 'isolate',
    pointerEvents: 'auto',
  })

  const handleToolClick = useCallback(
    (toolId: ToolId) => {
      if (isPaused && !['pause', 'minimize', 'power', 'shortcuts'].includes(toolId)) return

      switch (toolId) {
        case 'select-parent':
          onSelectParent()
          break
        case 'select-child':
          onSelectChild()
          break
        case 'minimize':
          setMinimized(true)
          break
        case 'power':
          onDisable()
          break
        case 'pause':
          onTogglePause()
          break
        case 'eyedropper':
          onToggleEyedropper()
          break
        case 'inspect-all':
          onToggleInspectAll()
          break
        case 'search':
          onToggleSearch()
          break
        case 'layout-visualizer':
          onToggleLayoutVisualizer()
          break
        case 'screenshot':
          onScreenshot()
          break
        case 'region-screenshot':
          onToggleRegionScreenshot()
          break
        case 'full-screenshot':
          onFullPageScreenshot()
          break
        case 'ruler-guides':
          onToggleRulerGuides()
          break
        case 'design-overlay':
          onToggleDesignOverlay()
          break
        case 'shortcuts':
          onToggleShortcuts()
          break
        case 'sidepanel':
          try {
            chrome.runtime.sendMessage({ type: 'OPEN_SIDE_PANEL' }, (response) => {
              if (response?.success) {
                setSidePanelOpen(true)
              }
            })
          } catch (error) {
            console.error('[Gripper] Side panel error:', error)
          }
          break
        case 'inspector':
          onToggleInspector()
          break
        default:
          toggleTool(toolId)
      }
    },
    [
      toggleTool,
      setMinimized,
      onDisable,
      onSelectParent,
      onSelectChild,
      isPaused,
      onTogglePause,
      onToggleInspector,
      onToggleEyedropper,
      onToggleInspectAll,
      onToggleSearch,
      onToggleLayoutVisualizer,
      onScreenshot,
      onToggleRegionScreenshot,
      onFullPageScreenshot,
      onToggleRulerGuides,
      onToggleDesignOverlay,
      onToggleShortcuts,
      setSidePanelOpen,
    ]
  )

  // 全局键盘快捷键：严格排除 Cmd/Ctrl/Alt 系统组合键 + 渐进式 Escape + 仅选中元素时拦截 ↑/↓
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 绝不劫持浏览器/系统组合键（Cmd+C, Cmd+F, Cmd+V, Cmd+A, Cmd+S, Cmd+P 等）
      if (e.metaKey || e.ctrlKey || e.altKey) return

      // 使用 composedPath 检测 Shadow DOM 与页面内的可编辑元素
      const realTarget = (e.composedPath?.()[0] ?? e.target) as HTMLElement | null
      const isEditable =
        realTarget?.tagName === 'INPUT' ||
        realTarget?.tagName === 'TEXTAREA' ||
        realTarget?.tagName === 'SELECT' ||
        realTarget?.isContentEditable ||
        Boolean(realTarget?.closest?.('[contenteditable="true"]'))

      if (isEditable) return

      // 渐进式 Escape：优先关弹窗/框选/搜索/吸管/取消选中，最后再关闭扩展
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onProgressiveEscape()
        return
      }

      // 搜索/吸管/快捷键弹窗打开时不触发单键工具切换
      if (isSearchActive || isEyedropperActive) return

      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        e.preventDefault()
        onToggleShortcuts()
        return
      }

      if (isShortcutsOpen) return

      if (isPaused) {
        if (e.key.toUpperCase() === 'P' && !e.shiftKey) {
          e.preventDefault()
          handleToolClick('pause')
        }
        return
      }

      // 仅当存在选中元素时拦截上下方向键，避免破坏正常页面滚动
      if (e.key === 'ArrowUp' && hasSelectedElement) {
        e.preventDefault()
        e.stopPropagation()
        if (canSelectParent) onSelectParent()
        return
      }
      if (e.key === 'ArrowDown' && hasSelectedElement) {
        e.preventDefault()
        e.stopPropagation()
        if (canSelectChild) onSelectChild()
        return
      }

      // Shift+C 启动框选区域截图
      if (e.shiftKey && e.key.toUpperCase() === 'C') {
        e.preventDefault()
        e.stopPropagation()
        handleToolClick('region-screenshot')
        return
      }

      // Shift+A 一键复制 AI 提示词（避开 Vimium 等扩展将单键 x 映射为关闭标签页的冲突）
      if (e.shiftKey && e.key.toUpperCase() === 'A') {
        e.preventDefault()
        e.stopPropagation()
        onCopyForAi()
        return
      }

      // Shift+S 整页滚动长截图 / Shift+M 标尺参考线 / Shift+D 设计稿叠图
      if (e.shiftKey && e.key.toUpperCase() === 'S') {
        e.preventDefault()
        e.stopPropagation()
        handleToolClick('full-screenshot')
        return
      }
      if (e.shiftKey && e.key.toUpperCase() === 'M') {
        e.preventDefault()
        e.stopPropagation()
        handleToolClick('ruler-guides')
        return
      }
      if (e.shiftKey && e.key.toUpperCase() === 'D') {
        e.preventDefault()
        e.stopPropagation()
        handleToolClick('design-overlay')
        return
      }

      if (e.shiftKey) return

      const key = e.key.toUpperCase()
      const tool = tools.find((item) => item.shortcut?.toUpperCase() === key)
      if (tool) {
        e.preventDefault()
        handleToolClick(tool.id)
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [
    handleToolClick,
    hasSelectedElement,
    canSelectParent,
    canSelectChild,
    onSelectParent,
    onSelectChild,
    isPaused,
    onProgressiveEscape,
    isSearchActive,
    isEyedropperActive,
    isShortcutsOpen,
    onToggleShortcuts,
    onCopyForAi,
  ])

  if (isMinimized) {
    return (
      <button
        type="button"
        style={{
          position: 'fixed',
          bottom: '0',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 2147483647,
          padding: '3px 16px',
          backgroundColor: isDark ? 'rgba(20, 20, 24, 0.96)' : 'rgba(255, 255, 255, 0.97)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: `1px solid ${isDark ? 'rgba(63, 63, 70, 0.7)' : 'rgba(228, 228, 231, 0.9)'}`,
          borderBottom: 'none',
          borderRadius: '8px 8px 0 0',
          boxShadow: isDark ? '0 -2px 12px rgba(0, 0, 0, 0.4)' : '0 -2px 12px rgba(0, 0, 0, 0.08)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'auto',
        }}
        onClick={() => setMinimized(false)}
        aria-label={t.expand}
        title={t.expand}
      >
        <Minus size={14} style={{ color: isDark ? '#a1a1aa' : '#71717a' }} />
      </button>
    )
  }

  const navigationTools = getToolsByGroup('navigation')
  const mainTools = getToolsByGroup('tools')
  const viewTools = getToolsByGroup('view')
  const controlTools = getToolsByGroup('control')
  const PauseIcon = getPausePlayIcon(isPaused)

  return (
    <div ref={dockRef} style={getToolbarStyle()} role="toolbar" aria-label="Gripper Toolbar">
      {/* 拖拽手柄（双击复位到底部居中） */}
      <div
        onPointerDown={handleGripPointerDown}
        onDoubleClick={() => setCustomPos(null)}
        title={t.dragHint}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '16px',
          height: '28px',
          cursor: 'grab',
          color: isDark ? '#52525b' : '#a1a1aa',
          flexShrink: 0,
        }}
      >
        <GripVertical size={13} />
      </div>

      {navigationTools.map((tool) => (
        <ToolbarButton
          key={tool.id}
          tool={tool}
          theme={theme}
          tooltipPlacement={tooltipPlacement}
          disabled={isPaused || (tool.id === 'select-parent' ? !canSelectParent : !canSelectChild)}
          onClick={() => handleToolClick(tool.id)}
          t={t}
        />
      ))}

      <ToolbarDivider theme={theme} />

      {mainTools.map((tool) => (
        <ToolbarButton
          key={tool.id}
          tool={tool}
          theme={theme}
          tooltipPlacement={tooltipPlacement}
          isActive={
            tool.id === 'inspector'
              ? isInspectorActive
              : tool.id === 'eyedropper'
                ? isEyedropperActive
                : tool.id === 'inspect-all'
                  ? isInspectAllActive
                  : tool.id === 'search'
                    ? isSearchActive
                    : tool.id === 'layout-visualizer'
                      ? isLayoutVisualizerActive
                      : tool.id === 'region-screenshot'
                        ? isRegionScreenshotActive
                        : tool.id === 'ruler-guides'
                          ? isRulerGuidesActive
                          : tool.id === 'design-overlay'
                            ? isDesignOverlayActive
                            : activeTools.includes(tool.id)
          }
          disabled={isPaused}
          onClick={() => handleToolClick(tool.id)}
          t={t}
        />
      ))}

      <ToolbarDivider theme={theme} />

      {viewTools.map((tool) => (
        <ToolbarButton
          key={tool.id}
          tool={tool}
          theme={theme}
          tooltipPlacement={tooltipPlacement}
          isActive={tool.id === 'shortcuts' ? isShortcutsOpen : false}
          disabled={isPaused && tool.id !== 'shortcuts'}
          onClick={() => handleToolClick(tool.id)}
          t={t}
        />
      ))}

      <ToolbarDivider theme={theme} />

      <ToolbarButton
        tool={{
          ...controlTools.find((item) => item.id === 'pause')!,
          label: isPaused ? 'resume' : 'pause',
          icon: PauseIcon,
        }}
        theme={theme}
        tooltipPlacement={tooltipPlacement}
        isActive={isPaused}
        onClick={() => handleToolClick('pause')}
        t={t}
      />
      <ToolbarButton
        tool={controlTools.find((item) => item.id === 'minimize')!}
        theme={theme}
        tooltipPlacement={tooltipPlacement}
        onClick={() => handleToolClick('minimize')}
        t={t}
      />
      <ToolbarButton
        tool={controlTools.find((item) => item.id === 'power')!}
        theme={theme}
        tooltipPlacement={tooltipPlacement}
        onClick={() => handleToolClick('power')}
        t={t}
      />
    </div>
  )
}
