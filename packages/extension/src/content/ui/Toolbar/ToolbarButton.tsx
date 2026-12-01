import { useState, useRef, useEffect } from 'react'
import type { Tool } from '@/types'
import type { I18nMessages } from '@/i18n'

interface ToolbarButtonProps {
  tool: Tool
  theme: 'light' | 'dark'
  isActive?: boolean
  onClick: () => void
  disabled?: boolean
  tooltipPlacement?: 'top' | 'bottom'
  t: I18nMessages['toolbar']
}

/**
 * 工具栏按钮组件（完整 aria-label + 键盘焦点提示 + 自动方向 Tooltip）
 */
export function ToolbarButton({
  tool,
  theme,
  isActive = false,
  onClick,
  disabled = false,
  tooltipPlacement = 'top',
  t,
}: ToolbarButtonProps) {
  const Icon = tool.icon
  const isDark = theme === 'dark'
  const [showTooltip, setShowTooltip] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const timeoutRef = useRef<number | undefined>(undefined)

  const label = t[tool.label as keyof typeof t] || tool.label
  const ariaLabel = tool.shortcut ? `${label} (${tool.shortcut})` : label

  const getColor = () => {
    if (disabled) return isDark ? '#71717a' : '#a1a1aa'
    if (isActive) return isDark ? '#ffffff' : '#09090b'
    return isDark ? '#d4d4d8' : '#3f3f46'
  }

  const getBgColor = () => {
    if (isActive) return isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.08)'
    return 'transparent'
  }

  const buttonStyle: React.CSSProperties = {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    color: getColor(),
    backgroundColor: getBgColor(),
    transition: 'all 120ms ease',
    border: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.45 : 1,
    flexShrink: 0,
  }

  const indicatorStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: '3px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: '4px',
    height: '4px',
    borderRadius: '9999px',
    backgroundColor: '#3b82f6',
  }

  const handleMouseEnter = () => {
    timeoutRef.current = window.setTimeout(() => setShowTooltip(true), 280)
  }

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setShowTooltip(false)
  }

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  const isBottom = tooltipPlacement === 'bottom'

  return (
    <div style={{ position: 'relative' }}>
      <button
        ref={buttonRef}
        type="button"
        style={buttonStyle}
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-pressed={tool.toggle ? isActive : undefined}
        onFocus={() => setShowTooltip(true)}
        onBlur={() => setShowTooltip(false)}
        onMouseEnter={(e) => {
          handleMouseEnter()
          if (!disabled && !isActive) {
            e.currentTarget.style.backgroundColor = isDark
              ? 'rgba(255, 255, 255, 0.1)'
              : 'rgba(0, 0, 0, 0.06)'
            e.currentTarget.style.color = isDark ? '#ffffff' : '#09090b'
          }
        }}
        onMouseLeave={(e) => {
          handleMouseLeave()
          if (!disabled && !isActive) {
            e.currentTarget.style.backgroundColor = 'transparent'
            e.currentTarget.style.color = getColor()
          }
        }}
      >
        <Icon size={16} />
        {isActive && tool.toggle && <span style={indicatorStyle} />}
      </button>

      {showTooltip && (
        <div
          style={{
            position: 'absolute',
            ...(isBottom ? { top: '100%', marginTop: '10px' } : { bottom: '100%', marginBottom: '10px' }),
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '5px 9px',
            backgroundColor: isDark ? '#27272a' : '#18181b',
            color: '#fff',
            fontSize: '11.5px',
            fontWeight: 500,
            borderRadius: '6px',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
            zIndex: 2147483647,
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            pointerEvents: 'none',
          }}
        >
          <span>{label}</span>
          {tool.shortcut && (
            <kbd
              style={{
                padding: '1px 5px',
                backgroundColor: 'rgba(255,255,255,0.16)',
                borderRadius: '4px',
                fontSize: '10.5px',
                fontFamily: 'ui-monospace, monospace',
              }}
            >
              {tool.shortcut}
            </kbd>
          )}
        </div>
      )}
    </div>
  )
}
