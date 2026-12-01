export interface RectBox {
  top: number
  left: number
  width: number
  height: number
  right: number
  bottom: number
}

export interface DistanceSegment {
  startX: number
  startY: number
  endX: number
  endY: number
  value: number
  orientation: 'h' | 'v'
  labelX: number
  labelY: number
}

function makeHorizontal(x1: number, x2: number, y: number): DistanceSegment | null {
  const startX = Math.min(x1, x2)
  const endX = Math.max(x1, x2)
  const value = Math.round(endX - startX)
  if (value <= 0) return null
  return {
    startX,
    startY: y,
    endX,
    endY: y,
    value,
    orientation: 'h',
    labelX: startX + (endX - startX) / 2,
    labelY: y,
  }
}

function makeVertical(y1: number, y2: number, x: number): DistanceSegment | null {
  const startY = Math.min(y1, y2)
  const endY = Math.max(y1, y2)
  const value = Math.round(endY - startY)
  if (value <= 0) return null
  return {
    startX: x,
    startY,
    endX: x,
    endY,
    value,
    orientation: 'v',
    labelX: x,
    labelY: startY + (endY - startY) / 2,
  }
}

function isContained(inner: RectBox, outer: RectBox): boolean {
  return (
    inner.left >= outer.left - 1 &&
    inner.right <= outer.right + 1 &&
    inner.top >= outer.top - 1 &&
    inner.bottom <= outer.bottom + 1
  )
}

/**
 * 计算两个元素之间的 Figma 风格红线间距：
 * - 父子包含关系：展示内部元素到外部容器四边的精确内距（top/right/bottom/left）
 * - 独立分离/相交关系：展示水平和垂直方向的最近边界间距
 */
export function calculateDistanceSegments(
  selectRect: RectBox,
  hoverRect: RectBox
): DistanceSegment[] {
  const segments: DistanceSegment[] = []

  // Case 1: hoverRect 在 selectRect 内部，或 selectRect 在 hoverRect 内部
  const hoverInsideSelect = isContained(hoverRect, selectRect)
  const selectInsideHover = !hoverInsideSelect && isContained(selectRect, hoverRect)

  if (hoverInsideSelect || selectInsideHover) {
    const inner = hoverInsideSelect ? hoverRect : selectRect
    const outer = hoverInsideSelect ? selectRect : hoverRect
    const midX = inner.left + inner.width / 2
    const midY = inner.top + inner.height / 2

    const topSeg = makeVertical(outer.top, inner.top, midX)
    const bottomSeg = makeVertical(inner.bottom, outer.bottom, midX)
    const leftSeg = makeHorizontal(outer.left, inner.left, midY)
    const rightSeg = makeHorizontal(inner.right, outer.right, midY)

    if (topSeg) segments.push(topSeg)
    if (bottomSeg) segments.push(bottomSeg)
    if (leftSeg) segments.push(leftSeg)
    if (rightSeg) segments.push(rightSeg)
    return segments
  }

  // Case 2: 分离或部分重叠元素
  const hoverCenterX = hoverRect.left + hoverRect.width / 2
  const hoverCenterY = hoverRect.top + hoverRect.height / 2

  // 水平方向距离
  const vOverlapStart = Math.max(selectRect.top, hoverRect.top)
  const vOverlapEnd = Math.min(selectRect.bottom, hoverRect.bottom)
  const hLineY = vOverlapEnd > vOverlapStart ? (vOverlapStart + vOverlapEnd) / 2 : hoverCenterY

  if (hoverRect.right < selectRect.left) {
    const seg = makeHorizontal(hoverRect.right, selectRect.left, hLineY)
    if (seg) segments.push(seg)
  } else if (hoverRect.left > selectRect.right) {
    const seg = makeHorizontal(selectRect.right, hoverRect.left, hLineY)
    if (seg) segments.push(seg)
  }

  // 垂直方向距离
  const hOverlapStart = Math.max(selectRect.left, hoverRect.left)
  const hOverlapEnd = Math.min(selectRect.right, hoverRect.right)
  const vLineX = hOverlapEnd > hOverlapStart ? (hOverlapStart + hOverlapEnd) / 2 : hoverCenterX

  if (hoverRect.bottom < selectRect.top) {
    const seg = makeVertical(hoverRect.bottom, selectRect.top, vLineX)
    if (seg) segments.push(seg)
  } else if (hoverRect.top > selectRect.bottom) {
    const seg = makeVertical(selectRect.bottom, hoverRect.top, vLineX)
    if (seg) segments.push(seg)
  }

  return segments
}
