import { useEffect, useState, useCallback, useRef } from 'react'
import { queryAllDeep } from '@/lib/shadowDom'
import type { A11yIssue } from '@/types'

interface A11yOverlayProps {
  visible: boolean
  issues: A11yIssue[]
  onSelectElement: (el: Element) => void
}

interface ResolvedIssueTarget {
  index: number
  issue: A11yIssue
  element: Element
}

interface PinItem {
  index: number
  issue: A11yIssue
  element: Element
  top: number
  left: number
  width: number
  height: number
}

function resolveElement(selector: string, deepNodes: Element[]): Element | null {
  try {
    const direct = document.querySelector(selector)
    if (direct) return direct
  } catch {
    // ignore invalid selector
  }
  return (
    deepNodes.find((el) => {
      try {
        return el.matches(selector)
      } catch {
        return false
      }
    }) || null
  )
}

/**
 * 页内无障碍问题可视化编号标注层（点击标号直接选中对应元素）
 * 仅在 issues 变更时解析一次 DOM 映射，滚动/缩放仅读取 getBoundingClientRect 实现零卡顿更新
 */
export function A11yOverlay({ visible, issues, onSelectElement }: A11yOverlayProps) {
  const [pins, setPins] = useState<PinItem[]>([])
  const resolvedTargetsRef = useRef<ResolvedIssueTarget[]>([])

  const updatePositions = useCallback(() => {
    const targets = resolvedTargetsRef.current
    if (!visible || targets.length === 0) {
      setPins([])
      return
    }
    const next: PinItem[] = []
    for (const item of targets) {
      if (!item.element.isConnected) continue
      const rect = item.element.getBoundingClientRect()
      if (rect.width < 1 || rect.height < 1) continue
      if (
        rect.bottom < 0 ||
        rect.top > window.innerHeight ||
        rect.right < 0 ||
        rect.left > window.innerWidth
      ) {
        continue
      }
      next.push({
        index: item.index,
        issue: item.issue,
        element: item.element,
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      })
    }
    setPins(next)
  }, [visible])

  useEffect(() => {
    if (!visible || issues.length === 0) {
      resolvedTargetsRef.current = []
      return
    }

    // 仅在扫描结果变化时做一次深度节点解析，避免滚动期间重复扫 DOM
    const deepNodes = queryAllDeep(document, 1200)
    const resolved: ResolvedIssueTarget[] = []
    issues.forEach((issue, idx) => {
      if (!issue.selector) return
      const el = resolveElement(issue.selector, deepNodes)
      if (el) resolved.push({ index: idx + 1, issue, element: el })
    })
    resolvedTargetsRef.current = resolved

    let raf = window.requestAnimationFrame(updatePositions)
    const onScrollOrResize = () => {
      window.cancelAnimationFrame(raf)
      raf = window.requestAnimationFrame(updatePositions)
    }
    window.addEventListener('scroll', onScrollOrResize, { capture: true, passive: true })
    window.addEventListener('resize', onScrollOrResize, { passive: true })
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
    }
  }, [visible, issues, updatePositions])

  if (!visible || pins.length === 0) return null

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 2147483644 }}>
      {pins.map((pin) => {
        const color =
          pin.issue.severity === 'error'
            ? '#ef4444'
            : pin.issue.severity === 'warning'
              ? '#f59e0b'
              : '#0ea5e9'
        return (
          <div key={pin.issue.id}>
            {/* 虚线问题外框 */}
            <div
              style={{
                position: 'fixed',
                top: pin.top,
                left: pin.left,
                width: pin.width,
                height: pin.height,
                border: `1.5px dashed ${color}`,
                borderRadius: '3px',
                backgroundColor: `${color}12`,
                pointerEvents: 'none',
              }}
            />
            {/* 可点击编号徽章 */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onSelectElement(pin.element)
              }}
              title={`#${pin.index} [${pin.issue.wcag}] ${pin.issue.detail}`}
              style={{
                position: 'fixed',
                top: Math.min(window.innerHeight - 24, Math.max(4, pin.top - 10)),
                left: Math.min(window.innerWidth - 28, Math.max(4, pin.left - 10)),
                minWidth: '20px',
                height: '20px',
                padding: '0 5px',
                borderRadius: '9999px',
                border: '1.5px solid #ffffff',
                backgroundColor: color,
                color: '#ffffff',
                fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                fontSize: '10px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
                cursor: 'pointer',
                pointerEvents: 'auto',
              }}
            >
              {pin.index}
            </button>
          </div>
        )
      })}
    </div>
  )
}
