import { useEffect, useState, useMemo, useRef } from 'react'
import { calculateDistanceSegments, type DistanceSegment, type RectBox } from '@/lib/distance'

interface ElementHighlightProps {
  hoveredElement: Element | null
  selectedElement: Element | null
}

interface BoxModelOverlayData {
  margin: { top: number; right: number; bottom: number; left: number }
  padding: { top: number; right: number; bottom: number; left: number }
}

const COLORS = {
  selectBorder: '#ef4444',
  selectLabelBg: '#ef4444',
  hoverBorder: '#3b82f6',
  hoverBg: 'rgba(59, 130, 246, 0.12)',
  hoverLabelBg: '#3b82f6',
  guideLine: '#9ca3af',
  labelText: '#ffffff',
  marginBg: 'rgba(251, 191, 36, 0.25)',
  marginText: '#92400e',
  paddingBg: 'rgba(34, 197, 94, 0.25)',
  paddingText: '#166534',
  distanceBg: '#dc2626',
  distanceText: '#ffffff',
}

function getElementRect(element: Element): RectBox {
  const rect = element.getBoundingClientRect()
  const computed = window.getComputedStyle(element)
  const overflow = computed.overflow
  const overflowX = computed.overflowX
  const overflowY = computed.overflowY

  const hasOverflow =
    overflow === 'hidden' || overflow === 'clip' || overflow === 'scroll' ||
    overflowX === 'hidden' || overflowX === 'clip' || overflowX === 'scroll' ||
    overflowY === 'hidden' || overflowY === 'clip' || overflowY === 'scroll'

  if (hasOverflow) {
    const borderLeft = parseFloat(computed.borderLeftWidth) || 0
    const borderTop = parseFloat(computed.borderTopWidth) || 0
    const width = element.clientWidth
    const height = element.clientHeight
    return {
      top: rect.top + borderTop,
      left: rect.left + borderLeft,
      width,
      height,
      right: rect.left + borderLeft + width,
      bottom: rect.top + borderTop + height,
    }
  }

  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
    right: rect.right,
    bottom: rect.bottom,
  }
}

function getBoxModelOverlay(element: Element): BoxModelOverlayData {
  const computed = window.getComputedStyle(element)
  const parsePx = (value: string): number => parseFloat(value) || 0
  return {
    margin: {
      top: parsePx(computed.marginTop),
      right: parsePx(computed.marginRight),
      bottom: parsePx(computed.marginBottom),
      left: parsePx(computed.marginLeft),
    },
    padding: {
      top: parsePx(computed.paddingTop),
      right: parsePx(computed.paddingRight),
      bottom: parsePx(computed.paddingBottom),
      left: parsePx(computed.paddingLeft),
    },
  }
}

function getSelector(element: Element): string {
  const tag = element.tagName.toLowerCase()
  const id = element.id ? `#${element.id}` : ''
  const classes = Array.from(element.classList).slice(0, 4).map((c) => `.${c}`).join('')
  return `${tag}${id}${classes}`
}

export function ElementHighlight({ hoveredElement, selectedElement }: ElementHighlightProps) {
  // 通过单次 rAF 节流的 tick 驱动滚动/缩放重算，避免在 effect 体中同步 setState
  const [layoutTick, setLayoutTick] = useState(0)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    const scheduleUpdate = () => {
      if (rafRef.current !== null) return
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null
        setLayoutTick((t) => t + 1)
      })
    }

    window.addEventListener('scroll', scheduleUpdate, true)
    window.addEventListener('resize', scheduleUpdate)
    return () => {
      window.removeEventListener('scroll', scheduleUpdate, true)
      window.removeEventListener('resize', scheduleUpdate)
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [])

  const viewportSize = useMemo(
    () => ({ width: window.innerWidth, height: window.innerHeight }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layoutTick]
  )

  const selectRect = useMemo(
    () => (selectedElement && selectedElement.isConnected ? getElementRect(selectedElement) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedElement, layoutTick]
  )

  const hoverRect = useMemo(() => {
    if (!hoveredElement || hoveredElement === selectedElement || !hoveredElement.isConnected) {
      return null
    }
    return getElementRect(hoveredElement)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoveredElement, selectedElement, layoutTick])

  const selectBoxModel = useMemo(
    () => (selectedElement && selectedElement.isConnected ? getBoxModelOverlay(selectedElement) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedElement, layoutTick]
  )

  const hoverBoxModel = useMemo(() => {
    if (!hoveredElement || hoveredElement === selectedElement || !hoveredElement.isConnected) {
      return null
    }
    return getBoxModelOverlay(hoveredElement)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoveredElement, selectedElement, layoutTick])

  const distanceSegments = useMemo(() => {
    if (!selectRect || !hoverRect) return []
    return calculateDistanceSegments(selectRect, hoverRect)
  }, [selectRect, hoverRect])

  const edgeDistances = useMemo(() => {
    if (!selectRect) return null
    return {
      top: Math.round(selectRect.top),
      right: Math.round(viewportSize.width - selectRect.right),
      bottom: Math.round(viewportSize.height - selectRect.bottom),
      left: Math.round(selectRect.left),
    }
  }, [selectRect, viewportSize])

  return (
    <>
      {selectRect && selectedElement && (
        <>
          <GuideLines rect={selectRect} viewportSize={viewportSize} />
          {selectBoxModel && <MarginPaddingOverlay rect={selectRect} boxModel={selectBoxModel} />}
          <SelectHighlight
            rect={selectRect}
            viewportHeight={viewportSize.height}
            edgeDistances={distanceSegments.length === 0 ? edgeDistances : null}
          />
        </>
      )}
      {hoverRect && hoveredElement && (
        <>
          <HoverHighlight
            rect={hoverRect}
            element={hoveredElement}
            boxModel={hoverBoxModel}
            viewportHeight={viewportSize.height}
          />
          {distanceSegments.length > 0 && <DistanceLines segments={distanceSegments} />}
        </>
      )}
    </>
  )
}

const labelBaseStyle: React.CSSProperties = {
  position: 'fixed',
  padding: '2px 6px',
  color: COLORS.labelText,
  fontSize: '11px',
  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
  lineHeight: '1.35',
  wordBreak: 'break-all',
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  zIndex: 2147483645,
  pointerEvents: 'none',
  borderRadius: '2px',
}

const sizeBaseStyle: React.CSSProperties = {
  position: 'fixed',
  padding: '2px 5px',
  color: COLORS.labelText,
  fontSize: '10px',
  fontFamily: 'ui-monospace, monospace',
  whiteSpace: 'nowrap',
  lineHeight: '1.2',
  zIndex: 2147483645,
  pointerEvents: 'none',
  borderRadius: '2px',
}

function HoverHighlight({
  rect,
  element,
  boxModel,
  viewportHeight,
}: {
  rect: RectBox
  element: Element
  boxModel: BoxModelOverlayData | null
  viewportHeight: number
}) {
  const selector = getSelector(element)
  const placeLabelInsideTop = rect.top < 24
  const placeSizeInsideBottom = rect.bottom > viewportHeight - 22

  return (
    <>
      {boxModel && <MarginPaddingOverlay rect={rect} boxModel={boxModel} isHover />}
      <div
        style={{
          position: 'fixed',
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          pointerEvents: 'none',
          zIndex: 2147483640,
          border: `1px solid ${COLORS.hoverBorder}`,
          backgroundColor: COLORS.hoverBg,
          boxSizing: 'border-box',
        }}
      />
      <div
        style={{
          ...labelBaseStyle,
          top: placeLabelInsideTop ? Math.max(2, rect.top + 2) : rect.top,
          left: Math.max(2, rect.left),
          maxWidth: Math.min(Math.max(rect.width, 180), 320),
          backgroundColor: COLORS.hoverLabelBg,
          transform: placeLabelInsideTop ? 'none' : 'translateY(-100%)',
        }}
      >
        {selector}
      </div>
      <div
        style={{
          ...sizeBaseStyle,
          top: placeSizeInsideBottom ? Math.min(viewportHeight - 18, rect.bottom - 18) : rect.bottom,
          left: rect.right,
          backgroundColor: COLORS.hoverLabelBg,
          transform: 'translate(-100%, 0)',
        }}
      >
        {Math.round(rect.width)} × {Math.round(rect.height)}
      </div>
    </>
  )
}

function SelectHighlight({
  rect,
  viewportHeight,
  edgeDistances,
}: {
  rect: RectBox
  viewportHeight: number
  edgeDistances: { top: number; right: number; bottom: number; left: number } | null
}) {
  const stripePattern =
    'repeating-linear-gradient(-45deg, transparent, transparent 2px, rgba(239, 68, 68, 0.15) 2px, rgba(239, 68, 68, 0.15) 4px)'
  const placeSizeInsideBottom = rect.bottom > viewportHeight - 22

  return (
    <>
      <div
        style={{
          position: 'fixed',
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          pointerEvents: 'none',
          zIndex: 2147483644,
          border: `1.5px solid ${COLORS.selectBorder}`,
          backgroundImage: stripePattern,
          boxSizing: 'border-box',
        }}
      />
      <div
        style={{
          ...sizeBaseStyle,
          top: placeSizeInsideBottom ? Math.min(viewportHeight - 18, rect.bottom - 18) : rect.bottom,
          left: rect.right,
          backgroundColor: COLORS.selectLabelBg,
          transform: 'translate(-100%, 0)',
        }}
      >
        {Math.round(rect.width)} × {Math.round(rect.height)}
      </div>
      {edgeDistances && <EdgeDistanceLabels rect={rect} distances={edgeDistances} />}
    </>
  )
}

function GuideLines({
  rect,
  viewportSize,
}: {
  rect: RectBox
  viewportSize: { width: number; height: number }
}) {
  const lineStyle: React.CSSProperties = { position: 'fixed', pointerEvents: 'none', zIndex: 2147483638 }
  const dashedH = {
    backgroundImage: `repeating-linear-gradient(90deg, ${COLORS.guideLine} 0, ${COLORS.guideLine} 3px, transparent 3px, transparent 6px)`,
  }
  const dashedV = {
    backgroundImage: `repeating-linear-gradient(180deg, ${COLORS.guideLine} 0, ${COLORS.guideLine} 3px, transparent 3px, transparent 6px)`,
  }

  return (
    <>
      <div style={{ ...lineStyle, top: 0, left: rect.left, width: '1px', height: Math.max(0, rect.top), ...dashedV }} />
      <div style={{ ...lineStyle, top: 0, left: rect.right, width: '1px', height: Math.max(0, rect.top), ...dashedV }} />
      <div style={{ ...lineStyle, top: rect.bottom, left: rect.left, width: '1px', height: Math.max(0, viewportSize.height - rect.bottom), ...dashedV }} />
      <div style={{ ...lineStyle, top: rect.bottom, left: rect.right, width: '1px', height: Math.max(0, viewportSize.height - rect.bottom), ...dashedV }} />
      <div style={{ ...lineStyle, top: rect.top, left: 0, width: Math.max(0, rect.left), height: '1px', ...dashedH }} />
      <div style={{ ...lineStyle, top: rect.bottom, left: 0, width: Math.max(0, rect.left), height: '1px', ...dashedH }} />
      <div style={{ ...lineStyle, top: rect.top, left: rect.right, width: Math.max(0, viewportSize.width - rect.right), height: '1px', ...dashedH }} />
      <div style={{ ...lineStyle, top: rect.bottom, left: rect.right, width: Math.max(0, viewportSize.width - rect.right), height: '1px', ...dashedH }} />
    </>
  )
}

function MarginPaddingOverlay({
  rect,
  boxModel,
  isHover = false,
}: {
  rect: RectBox
  boxModel: BoxModelOverlayData
  isHover?: boolean
}) {
  const { margin, padding } = boxModel
  const zBase = isHover ? 2147483639 : 2147483641

  return (
    <>
      {margin.top > 0 && <SpacingBlock top={rect.top - margin.top} left={rect.left} width={rect.width} height={margin.top} value={margin.top} type="margin" zIndex={zBase} />}
      {margin.bottom > 0 && <SpacingBlock top={rect.bottom} left={rect.left} width={rect.width} height={margin.bottom} value={margin.bottom} type="margin" zIndex={zBase} />}
      {margin.left > 0 && <SpacingBlock top={rect.top} left={rect.left - margin.left} width={margin.left} height={rect.height} value={margin.left} type="margin" zIndex={zBase} />}
      {margin.right > 0 && <SpacingBlock top={rect.top} left={rect.right} width={margin.right} height={rect.height} value={margin.right} type="margin" zIndex={zBase} />}
      {padding.top > 0 && <SpacingBlock top={rect.top} left={rect.left} width={rect.width} height={padding.top} value={padding.top} type="padding" zIndex={zBase + 1} />}
      {padding.bottom > 0 && <SpacingBlock top={rect.bottom - padding.bottom} left={rect.left} width={rect.width} height={padding.bottom} value={padding.bottom} type="padding" zIndex={zBase + 1} />}
      {padding.left > 0 && <SpacingBlock top={rect.top + padding.top} left={rect.left} width={padding.left} height={Math.max(0, rect.height - padding.top - padding.bottom)} value={padding.left} type="padding" zIndex={zBase + 1} />}
      {padding.right > 0 && <SpacingBlock top={rect.top + padding.top} left={rect.right - padding.right} width={padding.right} height={Math.max(0, rect.height - padding.top - padding.bottom)} value={padding.right} type="padding" zIndex={zBase + 1} />}
    </>
  )
}

function SpacingBlock({
  top,
  left,
  width,
  height,
  value,
  type,
  zIndex,
}: {
  top: number
  left: number
  width: number
  height: number
  value: number
  type: 'margin' | 'padding'
  zIndex: number
}) {
  const isMargin = type === 'margin'
  const showValue = (width >= 18 && height >= 12) || (width >= 12 && height >= 18)
  return (
    <div
      style={{
        position: 'fixed',
        top,
        left,
        width,
        height,
        backgroundColor: isMargin ? COLORS.marginBg : COLORS.paddingBg,
        pointerEvents: 'none',
        zIndex,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {showValue && value > 0 && (
        <span
          style={{
            fontSize: '9px',
            fontFamily: 'ui-monospace, monospace',
            fontWeight: 600,
            color: isMargin ? COLORS.marginText : COLORS.paddingText,
          }}
        >
          {Math.round(value)}
        </span>
      )}
    </div>
  )
}

function EdgeDistanceLabels({
  rect,
  distances,
}: {
  rect: RectBox
  distances: { top: number; right: number; bottom: number; left: number }
}) {
  const labelStyle: React.CSSProperties = {
    position: 'fixed',
    padding: '1px 4px',
    borderRadius: '2px',
    backgroundColor: COLORS.distanceBg,
    color: COLORS.distanceText,
    fontSize: '10px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 600,
    whiteSpace: 'nowrap',
    lineHeight: '1.2',
    zIndex: 2147483645,
    pointerEvents: 'none',
    transform: 'translate(-50%, -50%)',
  }
  const lineStyle: React.CSSProperties = {
    position: 'fixed',
    backgroundColor: COLORS.distanceBg,
    pointerEvents: 'none',
    zIndex: 2147483645,
  }

  return (
    <>
      {distances.left > 10 && (
        <>
          <div style={{ ...lineStyle, top: rect.top + rect.height / 2, left: 0, width: distances.left, height: '1px' }} />
          <div style={{ ...labelStyle, top: rect.top + rect.height / 2, left: distances.left / 2 }}>{distances.left}</div>
        </>
      )}
      {distances.top > 10 && (
        <>
          <div style={{ ...lineStyle, top: 0, left: rect.left + rect.width / 2, width: '1px', height: distances.top }} />
          <div style={{ ...labelStyle, top: distances.top / 2, left: rect.left + rect.width / 2 }}>{distances.top}</div>
        </>
      )}
      {distances.right > 10 && (
        <>
          <div style={{ ...lineStyle, top: rect.top + rect.height / 2, left: rect.right, width: distances.right, height: '1px' }} />
          <div style={{ ...labelStyle, top: rect.top + rect.height / 2, left: rect.right + distances.right / 2 }}>{distances.right}</div>
        </>
      )}
      {distances.bottom > 10 && (
        <>
          <div style={{ ...lineStyle, top: rect.bottom, left: rect.left + rect.width / 2, width: '1px', height: distances.bottom }} />
          <div style={{ ...labelStyle, top: rect.bottom + distances.bottom / 2, left: rect.left + rect.width / 2 }}>{distances.bottom}</div>
        </>
      )}
    </>
  )
}

function DistanceLines({ segments }: { segments: DistanceSegment[] }) {
  const lineStyle: React.CSSProperties = {
    position: 'fixed',
    backgroundColor: COLORS.distanceBg,
    pointerEvents: 'none',
    zIndex: 2147483647,
  }
  const labelStyle: React.CSSProperties = {
    position: 'fixed',
    padding: '1px 5px',
    borderRadius: '3px',
    backgroundColor: COLORS.distanceBg,
    color: COLORS.distanceText,
    fontSize: '10px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 600,
    whiteSpace: 'nowrap',
    lineHeight: '1.3',
    zIndex: 2147483647,
    pointerEvents: 'none',
    transform: 'translate(-50%, -50%)',
  }

  return (
    <>
      {segments.map((seg, idx) =>
        seg.orientation === 'h' ? (
          <div key={`h-${idx}`}>
            <div style={{ ...lineStyle, top: seg.startY, left: seg.startX, width: seg.endX - seg.startX, height: '1px' }} />
            <div style={{ ...lineStyle, top: seg.startY - 4, left: seg.startX, width: '1px', height: '9px' }} />
            <div style={{ ...lineStyle, top: seg.endY - 4, left: seg.endX, width: '1px', height: '9px' }} />
            <div style={{ ...labelStyle, top: seg.labelY - 12, left: seg.labelX }}>{seg.value}</div>
          </div>
        ) : (
          <div key={`v-${idx}`}>
            <div style={{ ...lineStyle, top: seg.startY, left: seg.startX, width: '1px', height: seg.endY - seg.startY }} />
            <div style={{ ...lineStyle, top: seg.startY, left: seg.startX - 4, width: '9px', height: '1px' }} />
            <div style={{ ...lineStyle, top: seg.endY, left: seg.endX - 4, width: '9px', height: '1px' }} />
            <div style={{ ...labelStyle, top: seg.labelY, left: seg.labelX + 16 }}>{seg.value}</div>
          </div>
        )
      )}
    </>
  )
}
