import { useState, useRef } from 'react'

interface RegionCaptureProps {
  isActive: boolean
  hint: string
  onCapture: (rect: { x: number; y: number; width: number; height: number }) => void
  onCancel: () => void
}

export function RegionCapture({ isActive, hint, onCapture, onCancel }: RegionCaptureProps) {
  const [selection, setSelection] = useState<{
    x: number
    y: number
    width: number
    height: number
  } | null>(null)
  const startRef = useRef<{ x: number; y: number } | null>(null)

  if (!isActive) return null

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) {
      onCancel()
      return
    }
    e.preventDefault()
    e.stopPropagation()
    startRef.current = { x: e.clientX, y: e.clientY }
    setSelection({ x: e.clientX, y: e.clientY, width: 0, height: 0 })
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current) return
    const x = Math.min(startRef.current.x, e.clientX)
    const y = Math.min(startRef.current.y, e.clientY)
    const width = Math.abs(e.clientX - startRef.current.x)
    const height = Math.abs(e.clientY - startRef.current.y)
    setSelection({ x, y, width, height })
  }

  const handlePointerUp = () => {
    if (!startRef.current || !selection) {
      startRef.current = null
      return
    }
    const finalRect = selection
    startRef.current = null
    setSelection(null)
    if (finalRect.width >= 8 && finalRect.height >= 8) {
      onCapture(finalRect)
    } else {
      onCancel()
    }
  }

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483646,
        cursor: 'crosshair',
        backgroundColor: selection ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.35)',
        pointerEvents: 'auto',
        userSelect: 'none',
      }}
    >
      {/* 顶部操作提示条 */}
      {!selection && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 16px',
            borderRadius: '9999px',
            backgroundColor: 'rgba(20, 20, 24, 0.94)',
            color: '#fafafa',
            fontSize: '12px',
            fontWeight: 500,
            border: '1px solid rgba(255,255,255,0.15)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            pointerEvents: 'none',
          }}
        >
          {hint}
        </div>
      )}

      {/* 选区框 */}
      {selection && selection.width > 0 && selection.height > 0 && (
        <div
          style={{
            position: 'fixed',
            left: selection.x,
            top: selection.y,
            width: selection.width,
            height: selection.height,
            border: '2px solid #3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.08)',
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.35)',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: selection.y > 26 ? '-24px' : '4px',
              left: '0px',
              padding: '2px 7px',
              borderRadius: '4px',
              backgroundColor: '#3b82f6',
              color: '#ffffff',
              fontSize: '11px',
              fontFamily: 'ui-monospace, SFMono-Regular, monospace',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            {Math.round(selection.width)} × {Math.round(selection.height)}
          </span>
        </div>
      )}
    </div>
  )
}
