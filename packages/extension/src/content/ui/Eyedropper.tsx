import { useEffect, useState, useCallback, useRef } from 'react'
import { Pipette } from 'lucide-react'
import { formatColorValue, parseColor } from '@/lib/color'
import { copyTextToClipboard } from '@/lib/clipboard'
import type { ColorFormat, PickedColorEntry } from '@/types'
import type { I18nMessages } from '@/i18n'

interface EyedropperProps {
  isActive: boolean
  t: I18nMessages['tips']
  onColorPick: (formattedColor: string, entry: PickedColorEntry) => void
  onClose: () => void
}

const MAGNIFIER_SIZE = 168
const GRID_SIZE = 21
const FORMATS: ColorFormat[] = ['HEX/HEXA', 'RGB/RGBA', 'HSL/HSLA', 'OKLCH', 'Tailwind']

interface NativeEyeDropper {
  open: () => Promise<{ sRGBHex: string }>
}

/**
 * 高性能 60fps Canvas 吸管取色组件
 * - 单一 Canvas 缩放绘制 21×21 像素网格（彻底消除 441 div 频繁重渲染）
 * - 支持 Tab/Space 实时切换 HEX / RGB / HSL / OKLCH / Tailwind
 * - 自动忽略工具栏点击并在滚动/缩放后重新采样
 * - 支持原生 window.EyeDropper 跨视口系统取色
 */
export function Eyedropper({ isActive, t, onColorPick, onClose }: EyedropperProps) {
  const [position, setPosition] = useState({ x: -300, y: -300 })
  const [hexColor, setHexColor] = useState('#000000')
  const [formatIndex, setFormatIndex] = useState(0)

  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const imageDataRef = useRef<ImageData | null>(null)
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const scaleRef = useRef({ x: 1, y: 1 })
  const rafRef = useRef<number | null>(null)
  const recaptureTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const currentFormat = FORMATS[formatIndex]
  const parsedCurrent = parseColor(hexColor)
  const displayValue = parsedCurrent
    ? formatColorValue(parsedCurrent, currentFormat)
    : hexColor

  // 截取视口（短暂隐藏自身宿主避免工具栏被采进截图）
  const captureScreen = useCallback(async () => {
    const host = document.getElementById('gripper-root')
    const prevVisibility = host?.style.visibility ?? ''
    try {
      if (host) host.style.visibility = 'hidden'
      await new Promise((resolve) => window.requestAnimationFrame(() => resolve(null)))

      const response = await new Promise<{ success: boolean; data?: string }>((resolve) => {
        chrome.runtime.sendMessage({ type: 'CAPTURE_FOR_EYEDROPPER' }, resolve)
      })

      if (host) host.style.visibility = prevVisibility

      if (response?.success && response.data) {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve()
          img.onerror = () => reject(new Error('Image load failed'))
          img.src = response.data!
        })

        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (ctx) {
          ctx.drawImage(img, 0, 0)
          imageDataRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height)
          sourceCanvasRef.current = canvas
          scaleRef.current = {
            x: canvas.width / Math.max(1, window.innerWidth),
            y: canvas.height / Math.max(1, window.innerHeight),
          }
        }
      }
    } catch (error) {
      if (host) host.style.visibility = prevVisibility
      console.error('[Gripper Eyedropper] Failed to capture screen:', error)
    }
  }, [])

  const sampleHexAt = useCallback((clientX: number, clientY: number): string => {
    const imageData = imageDataRef.current
    if (!imageData) return '#000000'

    const px = Math.round(clientX * scaleRef.current.x)
    const py = Math.round(clientY * scaleRef.current.y)
    const { width, height, data } = imageData

    if (px < 0 || py < 0 || px >= width || py >= height) return '#000000'
    const i = (py * width + px) * 4
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`
  }, [])

  const drawLoupe = useCallback((clientX: number, clientY: number) => {
    const srcCanvas = sourceCanvasRef.current
    const loupeCanvas = loupeCanvasRef.current
    if (!srcCanvas || !loupeCanvas) return

    const ctx = loupeCanvas.getContext('2d')
    if (!ctx) return

    const half = Math.floor(GRID_SIZE / 2)
    const cx = Math.round(clientX * scaleRef.current.x)
    const cy = Math.round(clientY * scaleRef.current.y)
    const cellPx = MAGNIFIER_SIZE / GRID_SIZE

    ctx.clearRect(0, 0, MAGNIFIER_SIZE, MAGNIFIER_SIZE)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(
      srcCanvas,
      cx - half,
      cy - half,
      GRID_SIZE,
      GRID_SIZE,
      0,
      0,
      MAGNIFIER_SIZE,
      MAGNIFIER_SIZE
    )

    // 柔和像素网格线
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)'
    ctx.lineWidth = 0.5
    ctx.beginPath()
    for (let i = 1; i < GRID_SIZE; i++) {
      const p = i * cellPx
      ctx.moveTo(p, 0)
      ctx.lineTo(p, MAGNIFIER_SIZE)
      ctx.moveTo(0, p)
      ctx.lineTo(MAGNIFIER_SIZE, p)
    }
    ctx.stroke()

    // 中心采样像素高亮框
    const centerOrigin = half * cellPx
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 3
    ctx.strokeRect(centerOrigin, centerOrigin, cellPx, cellPx)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1.5
    ctx.strokeRect(centerOrigin, centerOrigin, cellPx, cellPx)
  }, [])

  const commitPickedHex = useCallback(
    (hex: string) => {
      const parsed = parseColor(hex)
      const entry: PickedColorEntry = {
        hex: parsed?.hex || hex.toUpperCase(),
        rgb: parsed?.rgb || hex,
        hsl: parsed?.hsl || hex,
        oklch: parsed?.oklch || hex,
        tailwind: parsed?.tailwind || hex,
        timestamp: Date.now(),
      }
      const formatted = formatColorValue(entry, FORMATS[formatIndex])
      void copyTextToClipboard(formatted)
      chrome.runtime.sendMessage({ type: 'SAVE_PICKED_COLOR', payload: entry }).catch(() => {})
      onColorPick(formatted, entry)
    },
    [formatIndex, onColorPick]
  )

  const handleNativeEyeDropper = async () => {
    const EyeDropperCtor = (window as unknown as { EyeDropper?: new () => NativeEyeDropper })
      .EyeDropper
    if (!EyeDropperCtor) return
    try {
      const picker = new EyeDropperCtor()
      const res = await picker.open()
      if (res?.sRGBHex) {
        commitPickedHex(res.sRGBHex)
      }
    } catch {
      // User cancelled native eyedropper
    }
  }

  // 激活时截屏，并在滚动/缩放后防抖重截
  useEffect(() => {
    if (!isActive) return
    void captureScreen()

    const scheduleRecapture = () => {
      if (recaptureTimerRef.current) clearTimeout(recaptureTimerRef.current)
      recaptureTimerRef.current = setTimeout(() => {
        void captureScreen()
      }, 200)
    }

    window.addEventListener('scroll', scheduleRecapture, true)
    window.addEventListener('resize', scheduleRecapture)
    return () => {
      window.removeEventListener('scroll', scheduleRecapture, true)
      window.removeEventListener('resize', scheduleRecapture)
      if (recaptureTimerRef.current) clearTimeout(recaptureTimerRef.current)
      imageDataRef.current = null
      sourceCanvasRef.current = null
    }
  }, [isActive, captureScreen])

  // 鼠标与键盘交互
  useEffect(() => {
    if (!isActive) return

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as Element | null
      if (target?.closest('#gripper-root')) return
      const { clientX, clientY } = e
      if (rafRef.current !== null) return
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null
        setPosition({ x: clientX, y: clientY })
        setHexColor(sampleHexAt(clientX, clientY))
        drawLoupe(clientX, clientY)
      })
    }

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null
      if (target?.closest('#gripper-root')) return
      e.preventDefault()
      e.stopPropagation()
      const pickedHex = sampleHexAt(e.clientX, e.clientY)
      commitPickedHex(pickedHex)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      } else if (e.key === 'Tab' || e.key === ' ') {
        e.preventDefault()
        e.stopPropagation()
        setFormatIndex((prev) => (prev + 1) % FORMATS.length)
      }
    }

    document.addEventListener('mousemove', handleMouseMove, true)
    document.addEventListener('click', handleClick, true)
    document.addEventListener('keydown', handleKeyDown, true)
    document.body.style.cursor = 'crosshair'

    return () => {
      document.removeEventListener('mousemove', handleMouseMove, true)
      document.removeEventListener('click', handleClick, true)
      document.removeEventListener('keydown', handleKeyDown, true)
      document.body.style.cursor = ''
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [isActive, sampleHexAt, drawLoupe, commitPickedHex, onClose])

  if (!isActive) return null

  const hasNativeEyeDropper = typeof (window as unknown as { EyeDropper?: unknown }).EyeDropper === 'function'

  let magX = position.x + 22
  let magY = position.y + 22
  if (magX + MAGNIFIER_SIZE + 8 > window.innerWidth) magX = position.x - MAGNIFIER_SIZE - 22
  if (magY + MAGNIFIER_SIZE + 74 > window.innerHeight) magY = position.y - MAGNIFIER_SIZE - 86

  return (
    <>
      {/* 顶部模式提示与系统吸管入口 */}
      <div
        style={{
          position: 'fixed',
          top: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 2147483647,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '6px 12px',
          borderRadius: '9999px',
          backgroundColor: 'rgba(20, 20, 24, 0.94)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          color: '#fafafa',
          fontSize: '11.5px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
          pointerEvents: 'auto',
        }}
      >
        <span>{t.eyedropperHint}</span>
        {hasNativeEyeDropper && (
          <button
            type="button"
            onClick={handleNativeEyeDropper}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 8px',
              borderRadius: '9999px',
              border: 'none',
              backgroundColor: '#3b82f6',
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Pipette size={11} />
            <span>{t.nativeEyedropper}</span>
          </button>
        )}
      </div>

      {/* 60fps Canvas 放大镜 */}
      {position.x >= 0 && (
        <div
          style={{
            position: 'fixed',
            left: magX,
            top: magY,
            width: MAGNIFIER_SIZE,
            backgroundColor: '#141418',
            borderRadius: '12px',
            border: '2px solid rgba(255, 255, 255, 0.18)',
            boxShadow: '0 14px 40px rgba(0, 0, 0, 0.55)',
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: 2147483647,
          }}
        >
          <canvas
            ref={loupeCanvasRef}
            width={MAGNIFIER_SIZE}
            height={MAGNIFIER_SIZE}
            style={{ display: 'block', width: MAGNIFIER_SIZE, height: MAGNIFIER_SIZE }}
          />
          <div
            style={{
              padding: '8px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#0c0c10',
              borderTop: '1px solid rgba(255, 255, 255, 0.12)',
            }}
          >
            <div
              style={{
                width: '24px',
                height: '24px',
                backgroundColor: hexColor,
                border: '1.5px solid rgba(255, 255, 255, 0.35)',
                borderRadius: '5px',
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  color: '#ffffff',
                  fontSize: '11.5px',
                  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                  fontWeight: 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {displayValue}
              </div>
              <div
                style={{
                  color: '#a1a1aa',
                  fontSize: '9.5px',
                  fontFamily: 'ui-monospace, monospace',
                }}
              >
                {currentFormat} · Tab ↻
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
