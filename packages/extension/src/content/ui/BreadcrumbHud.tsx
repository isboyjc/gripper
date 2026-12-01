import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { SelectedElementInfo } from '@/types'

interface BreadcrumbHudProps {
  visible: boolean
  elementInfo: SelectedElementInfo | null
  theme: 'light' | 'dark'
  onSelectAncestor: (offset: number) => void
  onHoverChange?: (hovering: boolean) => void
}

function shortNodeLabel(tagName: string, id?: string, className?: string): string {
  if (id) return `${tagName}#${id}`
  const firstClass = className?.trim().split(/\s+/)[0]
  return firstClass ? `${tagName}.${firstClass}` : tagName
}

/**
 * Alt + 滚轮 / ↑↓ 切换父子层级时的实时面包屑深度浮条
 */
export function BreadcrumbHud({
  visible,
  elementInfo,
  theme,
  onSelectAncestor,
  onHoverChange,
}: BreadcrumbHudProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  if (!visible || !elementInfo) return null

  const isDark = theme === 'dark'
  const bg = isDark ? 'rgba(20, 20, 24, 0.94)' : 'rgba(255, 255, 255, 0.96)'
  const border = isDark ? 'rgba(63, 63, 70, 0.75)' : 'rgba(228, 228, 231, 0.95)'
  const text = isDark ? '#fafafa' : '#09090b'
  const muted = isDark ? '#a1a1aa' : '#71717a'
  const hoverBg = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(0, 0, 0, 0.06)'

  const ancestors = (elementInfo.ancestors || []).slice(-3)

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => {
        setHoveredIdx(null)
        onHoverChange?.(false)
      }}
      style={{
        position: 'fixed',
        bottom: '64px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 2147483647,
        maxWidth: 'calc(100vw - 32px)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '5px 10px',
        borderRadius: '9999px',
        backgroundColor: bg,
        border: `1px solid ${border}`,
        boxShadow: isDark ? '0 10px 28px rgba(0,0,0,0.55)' : '0 10px 28px rgba(0,0,0,0.14)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        fontFamily: 'ui-monospace, SFMono-Regular, monospace',
        fontSize: '11px',
        pointerEvents: 'auto',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
      }}
    >
      <span
        style={{
          padding: '1px 5px',
          borderRadius: '4px',
          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.045)',
          color: muted,
          fontSize: '9.5px',
          fontWeight: 600,
          marginRight: '2px',
          flexShrink: 0,
        }}
      >
        Alt+⇅
      </span>

      {ancestors.map((node, idx) => (
        <span key={`${node.tagName}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', minWidth: 0 }}>
          <button
            type="button"
            onClick={() => node.ancestorOffset && onSelectAncestor(node.ancestorOffset)}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
            style={{
              background: hoveredIdx === idx ? hoverBg : 'none',
              border: 'none',
              padding: '1px 5px',
              borderRadius: '4px',
              color: hoveredIdx === idx ? text : muted,
              fontFamily: 'inherit',
              fontSize: 'inherit',
              cursor: 'pointer',
              maxWidth: '120px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              transition: 'background-color 120ms ease, color 120ms ease',
            }}
          >
            {shortNodeLabel(node.tagName, node.id, node.className)}
          </button>
          <ChevronRight size={11} style={{ color: muted, opacity: 0.6, flexShrink: 0 }} />
        </span>
      ))}

      <span
        style={{
          padding: '1px 7px',
          borderRadius: '9999px',
          backgroundColor: 'rgba(59, 130, 246, 0.16)',
          color: '#3b82f6',
          fontWeight: 700,
          maxWidth: '180px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {shortNodeLabel(elementInfo.tagName, elementInfo.id, elementInfo.className)}
      </span>

      {elementInfo.inShadowDom && (
        <span
          style={{
            marginLeft: '2px',
            padding: '1px 5px',
            borderRadius: '4px',
            backgroundColor: 'rgba(20, 184, 166, 0.14)',
            color: isDark ? '#2dd4bf' : '#0f766e',
            fontSize: '9.5px',
            fontWeight: 600,
          }}
        >
          #shadow
        </span>
      )}

      {elementInfo.dimensions && (
        <span style={{ color: muted, fontSize: '10px', marginLeft: '4px', flexShrink: 0 }}>
          {elementInfo.dimensions.width}×{elementInfo.dimensions.height}
        </span>
      )}
    </div>
  )
}
