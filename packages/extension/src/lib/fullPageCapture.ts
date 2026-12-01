import { queryAllDeep } from './shadowDom'

/**
 * 整页滚动长截图拼接引擎（三层固定栏去重）
 * 1. DOM 层：全量穿透 Shadow DOM 扫描 fixed/sticky + 滚动前后坐标纹丝不动的元素（覆盖 fixed 壳内 absolute 底栏与 scroll 动态挂载栏）
 * 2. 步进层：采用 85% 重叠步进（留 15% 安全重叠带），避免无法隐藏的底栏遮挡正文
 * 3. 像素层：拼接前对比相邻屏顶/底边缘像素行，自动测出任何漏网的重复固定顶栏/底栏并在拼接时精准裁切（首屏留顶栏、末屏留底栏）
 */

export interface FullPageCaptureOptions {
  captureViewport: () => Promise<string | null>
  maxSlices?: number
  maxCanvasHeight?: number
  minSliceIntervalMs?: number
  signal?: AbortSignal
  onProgress?: (current: number, total: number) => void
}

export interface FullPageCaptureResult {
  canvas: HTMLCanvasElement
  logicalWidth: number
  logicalHeight: number
  dpr: number
  slicesCaptured: number
}

interface ScrollTarget {
  kind: 'window' | 'element'
  element: HTMLElement | null
  scrollHeight: number
  clientHeight: number
  rect: { top: number; left: number; width: number; height: number }
}

interface SavedElementStyle {
  el: HTMLElement
  role: 'top-or-float' | 'bottom'
  visibilityVal: string
  visibilityPriority: string
  opacityVal: string
  opacityPriority: string
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function waitPaint(extraMs = 80): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setTimeout(resolve, extraMs))
    })
  })
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = dataUrl
  })
}

function isScrollableOverflow(overflowY: string): boolean {
  return overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay'
}

/**
 * 自动探测页面真正的主滚动容器（优先整页文档滚动，其次面积最大的内部滚动容器）
 */
export function detectPrimaryScrollTarget(): ScrollTarget {
  const viewportW = Math.max(1, window.innerWidth)
  const viewportH = Math.max(1, window.innerHeight)

  const docEl = (document.scrollingElement || document.documentElement) as HTMLElement
  const htmlStyle = window.getComputedStyle(document.documentElement)
  const bodyStyle = document.body ? window.getComputedStyle(document.body) : null
  const docScrollHeight = Math.max(
    docEl?.scrollHeight || 0,
    document.body?.scrollHeight || 0,
    document.documentElement?.scrollHeight || 0
  )

  const docOverflowHidden =
    htmlStyle.overflowY === 'hidden' ||
    (bodyStyle?.overflowY === 'hidden' && docEl === document.body)

  const docCanScroll = !docOverflowHidden && docScrollHeight > viewportH + 24

  let bestInner: ScrollTarget | null = null
  const all = document.querySelectorAll('*')
  const limit = Math.min(all.length, 6000)

  for (let i = 0; i < limit; i++) {
    const node = all[i]
    if (!(node instanceof HTMLElement)) continue
    if (node === document.documentElement || node === document.body) continue
    if (
      node.id === 'gripper-root' ||
      node.hasAttribute('data-gripper-ignore') ||
      node.closest('#gripper-root, [data-gripper-ignore]')
    ) {
      continue
    }

    const sh = node.scrollHeight
    const ch = node.clientHeight
    if (sh <= ch + 40) continue

    const style = window.getComputedStyle(node)
    if (!isScrollableOverflow(style.overflowY)) continue

    const rect = node.getBoundingClientRect()
    if (rect.width < viewportW * 0.45 || rect.height < viewportH * 0.45) continue

    if (!bestInner || sh > bestInner.scrollHeight) {
      bestInner = {
        kind: 'element',
        element: node,
        scrollHeight: sh,
        clientHeight: ch,
        rect: {
          top: Math.max(0, rect.top),
          left: Math.max(0, rect.left),
          width: Math.min(viewportW, rect.width),
          height: Math.min(viewportH, rect.height),
        },
      }
    }
  }

  if (bestInner && (!docCanScroll || bestInner.scrollHeight > docScrollHeight + 80)) {
    return bestInner
  }

  return {
    kind: 'window',
    element: docEl,
    scrollHeight: Math.max(docScrollHeight, viewportH),
    clientHeight: viewportH,
    rect: { top: 0, left: 0, width: viewportW, height: viewportH },
  }
}

function registerFloatingElement(
  registry: Map<HTMLElement, SavedElementStyle>,
  node: HTMLElement,
  role: 'top-or-float' | 'bottom'
) {
  if (registry.has(node)) return
  registry.set(node, {
    el: node,
    role,
    visibilityVal: node.style.getPropertyValue('visibility'),
    visibilityPriority: node.style.getPropertyPriority('visibility'),
    opacityVal: node.style.getPropertyValue('opacity'),
    opacityPriority: node.style.getPropertyPriority('opacity'),
  })
}

/**
 * 扫描局部 fixed / sticky 浮层 + fixed 全屏容器内贴顶/贴底的 absolute 子栏（支持穿透开放 Shadow DOM）
 */
function scanFloatingFixedElements(
  registry: Map<HTMLElement, SavedElementStyle>,
  scrollContainer: HTMLElement | null,
  viewportW: number,
  viewportH: number,
  sliceIndex: number,
  immobileBaseline?: Map<HTMLElement, number>
) {
  const nodes = queryAllDeep(document, 18000)

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    if (!(node instanceof HTMLElement)) continue
    if (registry.has(node)) continue
    if (scrollContainer && (node === scrollContainer || node.contains(scrollContainer))) {
      continue
    }

    const style = window.getComputedStyle(node)
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.01) {
      continue
    }

    const rect = node.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) continue

    const isFullScreenShell = rect.height > viewportH * 0.65 && rect.width > viewportW * 0.65
    const isFixed = style.position === 'fixed'
    const isSticky = style.position === 'sticky'

    // 1. 常规 fixed / sticky 局部浮层
    if ((isFixed || isSticky) && !isFullScreenShell) {
      const isStickyTop = isSticky && style.top !== 'auto' && style.bottom === 'auto'
      const isBottomAnchored =
        !isStickyTop &&
        rect.height <= 240 &&
        rect.top >= viewportH * 0.6 &&
        rect.bottom >= viewportH - 48

      if (isSticky) {
        const stuckAtTop = rect.top <= 80 && sliceIndex > 0
        const stuckAtBottom = isBottomAnchored && style.bottom !== 'auto'
        if (!stuckAtTop && !stuckAtBottom) continue
      }

      registerFloatingElement(registry, node, isBottomAnchored ? 'bottom' : 'top-or-float')
      continue
    }

    // 2. 兜底检测：滚动前后屏幕纵坐标纹丝不动的贴顶/贴底条（捕获 fixed 壳内 absolute 底栏或 JS transform 浮层）
    if (
      sliceIndex > 0 &&
      immobileBaseline &&
      !isFullScreenShell &&
      rect.height <= 200 &&
      rect.width >= viewportW * 0.3
    ) {
      const prevTop = immobileBaseline.get(node)
      if (prevTop !== undefined && Math.abs(rect.top - prevTop) <= 1.5) {
        const isBottomBar = rect.top >= viewportH * 0.6 && rect.bottom >= viewportH - 48
        const isTopBar = rect.top <= 48
        if (isBottomBar || isTopBar) {
          registerFloatingElement(registry, node, isBottomBar ? 'bottom' : 'top-or-float')
        }
      }
    }
  }
}

/**
 * 在第 1 屏记录所有候选边缘条的视口 top 坐标，供第 2 屏判定“滚动后纹丝不动”的元素
 */
function recordEdgeBandBaseline(
  scrollContainer: HTMLElement | null,
  viewportW: number,
  viewportH: number
): Map<HTMLElement, number> {
  const map = new Map<HTMLElement, number>()
  const nodes = queryAllDeep(document, 18000)
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    if (!(node instanceof HTMLElement)) continue
    if (scrollContainer && (node === scrollContainer || node.contains(scrollContainer))) continue
    const rect = node.getBoundingClientRect()
    if (rect.height < 16 || rect.height > 200 || rect.width < viewportW * 0.3) continue
    if (rect.top <= 48 || rect.bottom >= viewportH - 48) {
      map.set(node, rect.top)
    }
  }
  return map
}

function hideElementStrong(saved: SavedElementStyle) {
  saved.el.style.setProperty('visibility', 'hidden', 'important')
  saved.el.style.setProperty('opacity', '0', 'important')
}

function restoreElementStyle(saved: SavedElementStyle) {
  if (saved.visibilityVal) {
    saved.el.style.setProperty('visibility', saved.visibilityVal, saved.visibilityPriority)
  } else {
    saved.el.style.removeProperty('visibility')
  }
  if (saved.opacityVal) {
    saved.el.style.setProperty('opacity', saved.opacityVal, saved.opacityPriority)
  } else {
    saved.el.style.removeProperty('opacity')
  }
}

function getScrollY(target: ScrollTarget): number {
  if (target.kind === 'element' && target.element) {
    return target.element.scrollTop
  }
  return Math.max(
    window.scrollY || 0,
    document.documentElement?.scrollTop || 0,
    document.body?.scrollTop || 0
  )
}

function setScrollY(target: ScrollTarget, y: number) {
  if (target.kind === 'element' && target.element) {
    target.element.scrollTop = y
    return
  }
  try {
    window.scrollTo({ top: y, left: 0, behavior: 'instant' as ScrollBehavior })
  } catch {
    window.scrollTo(0, y)
  }
  if (Math.abs(getScrollY(target) - y) > 2) {
    if (document.documentElement) document.documentElement.scrollTop = y
    if (document.body) document.body.scrollTop = y
  }
}

/**
 * 像素级重复固定顶栏/底栏检测（纯算法，可独立单测）
 * 比较两张采样帧的顶/底像素行，测出跨屏未移动且含真实非纯色内容的固定带高度
 */
export function detectStaticBandsFromRowData(
  dataA: Uint8ClampedArray,
  dataB: Uint8ClampedArray,
  width: number,
  height: number,
  maxBandHeight = 160
): { topBand: number; bottomBand: number } {
  const maxH = Math.min(maxBandHeight, Math.floor(height * 0.25))
  if (width < 4 || height < 20 || maxH < 4) return { topBand: 0, bottomBand: 0 }

  const analyzeRow = (y: number) => {
    const rowOffset = y * width * 4
    let samePixels = 0
    let variancePixels = 0
    const r0 = dataA[rowOffset]
    const g0 = dataA[rowOffset + 1]
    const b0 = dataA[rowOffset + 2]

    for (let x = 0; x < width; x++) {
      const idx = rowOffset + x * 4
      const diff =
        Math.abs(dataA[idx] - dataB[idx]) +
        Math.abs(dataA[idx + 1] - dataB[idx + 1]) +
        Math.abs(dataA[idx + 2] - dataB[idx + 2])
      if (diff <= 18) samePixels++

      const varDiff =
        Math.abs(dataA[idx] - r0) +
        Math.abs(dataA[idx + 1] - g0) +
        Math.abs(dataA[idx + 2] - b0)
      if (varDiff > 20) variancePixels++
    }

    return {
      isSame: samePixels / width >= 0.94,
      hasContent: variancePixels >= Math.max(3, Math.floor(width * 0.02)),
    }
  }

  // 1. 顶部扫描
  let topMatched = 0
  let topContentRows = 0
  let lastTopContentY = -1
  for (let y = 0; y < maxH; y++) {
    const info = analyzeRow(y)
    if (!info.isSame) break
    topMatched = y + 1
    if (info.hasContent) {
      topContentRows++
      lastTopContentY = y
    }
  }
  const topBand =
    topContentRows >= 3 ? Math.min(topMatched, lastTopContentY + 6) : 0

  // 2. 底部扫描（处理吸底版权条、随滚动显现的固定底栏）
  let bottomMatched = 0
  let bottomContentRows = 0
  let highestBottomContentDist = 0
  for (let d = 0; d < maxH; d++) {
    const y = height - 1 - d
    const info = analyzeRow(y)
    if (!info.isSame) break
    bottomMatched = d + 1
    if (info.hasContent) {
      bottomContentRows++
      highestBottomContentDist = d + 1
    }
  }
  const bottomBand =
    bottomContentRows >= 3 ? Math.min(bottomMatched, highestBottomContentDist + 6) : 0

  return { topBand, bottomBand }
}

function detectRepeatedBandsAcrossSlices(
  slices: Array<{ y: number; img: HTMLImageElement }>,
  regionLeft: number,
  regionWidth: number,
  regionTop: number,
  regionHeight: number,
  viewportW: number,
  viewportH: number
): { topBand: number; bottomBand: number } {
  if (slices.length < 2) return { topBand: 0, bottomBand: 0 }

  const sampleW = 240
  const sampleH = Math.max(20, Math.round(regionHeight))
  const sampleFrame = (img: HTMLImageElement): Uint8ClampedArray | null => {
    const c = document.createElement('canvas')
    c.width = sampleW
    c.height = sampleH
    const ctx = c.getContext('2d')
    if (!ctx) return null
    const sx = img.naturalWidth / Math.max(1, viewportW)
    const sy = img.naturalHeight / Math.max(1, viewportH)
    ctx.drawImage(
      img,
      regionLeft * sx,
      regionTop * sy,
      regionWidth * sx,
      regionHeight * sy,
      0,
      0,
      sampleW,
      sampleH
    )
    try {
      return ctx.getImageData(0, 0, sampleW, sampleH).data
    } catch {
      return null
    }
  }

  // 优先对比第 2 屏与第 3 屏（能同时抓住初始固定栏 + 滚动后才显现的吸底栏）；不足 3 屏则比对第 1 屏与第 2 屏
  const idxA = slices.length >= 3 ? 1 : 0
  const idxB = slices.length >= 3 ? 2 : 1
  const dataA = sampleFrame(slices[idxA].img)
  const dataB = sampleFrame(slices[idxB].img)
  if (!dataA || !dataB) return { topBand: 0, bottomBand: 0 }

  return detectStaticBandsFromRowData(dataA, dataB, sampleW, sampleH)
}

export async function captureFullPage(
  options: FullPageCaptureOptions
): Promise<FullPageCaptureResult> {
  const {
    captureViewport,
    maxSlices = 24,
    maxCanvasHeight = 16000,
    minSliceIntervalMs = 600,
    signal,
    onProgress,
  } = options

  const viewportW = Math.max(1, window.innerWidth)
  const viewportH = Math.max(1, window.innerHeight)
  const target = detectPrimaryScrollTarget()
  const scrollContainer = target.kind === 'element' ? target.element : null

  const origX = window.scrollX
  const origY = getScrollY(target)
  const origDocScrollBehavior = document.documentElement.style.scrollBehavior
  const origBodyScrollBehavior = document.body?.style.scrollBehavior || ''
  const origElemScrollBehavior = scrollContainer ? scrollContainer.style.scrollBehavior : ''

  const viewStepHeight = Math.max(1, Math.floor(target.clientHeight))
  const totalScrollHeight = Math.max(target.scrollHeight, viewStepHeight)
  const maxScrollTop = Math.max(0, totalScrollHeight - viewStepHeight)

  // 多屏页面采用 85% 步进保留 15% 安全重叠带，避免任何未隐藏的顶/底栏遮挡正文
  const effectiveStride =
    maxScrollTop > 0 ? Math.max(120, Math.floor(viewStepHeight * 0.85)) : viewStepHeight

  const rawSteps: number[] = [0]
  if (maxScrollTop > 0) {
    let cursor = effectiveStride
    while (cursor < totalScrollHeight && rawSteps.length < maxSlices) {
      const nextY = Math.min(cursor, maxScrollTop)
      if (nextY > rawSteps[rawSteps.length - 1] + 2) {
        rawSteps.push(nextY)
      }
      if (nextY >= maxScrollTop) break
      cursor += effectiveStride
    }
  }

  const isMultiSlice = rawSteps.length > 1
  const floatingRegistry = new Map<HTMLElement, SavedElementStyle>()
  let edgeBaseline: Map<HTMLElement, number> | undefined
  const slices: Array<{ y: number; img: HTMLImageElement }> = []
  let lastCaptureAt = 0

  const captureWithRetry = async (): Promise<string | null> => {
    const elapsed = Date.now() - lastCaptureAt
    if (lastCaptureAt > 0 && elapsed < minSliceIntervalMs) {
      await sleep(minSliceIntervalMs - elapsed)
    }
    if (signal?.aborted) {
      throw new DOMException('Capture cancelled', 'AbortError')
    }
    let dataUrl = await captureViewport()
    lastCaptureAt = Date.now()
    if (!dataUrl) {
      await sleep(750)
      if (signal?.aborted) {
        throw new DOMException('Capture cancelled', 'AbortError')
      }
      dataUrl = await captureViewport()
      lastCaptureAt = Date.now()
    }
    return dataUrl
  }

  try {
    document.documentElement.style.scrollBehavior = 'auto'
    if (document.body) document.body.style.scrollBehavior = 'auto'
    if (scrollContainer) scrollContainer.style.scrollBehavior = 'auto'

    for (let i = 0; i < rawSteps.length; i++) {
      if (signal?.aborted) {
        throw new DOMException('Capture cancelled', 'AbortError')
      }

      const isFirstSlice = i === 0
      const isLastSlice = i === rawSteps.length - 1

      setScrollY(target, rawSteps[i])
      await waitPaint(80)

      const actualY = Math.round(getScrollY(target))
      if (i > 0 && slices.length > 0 && actualY <= slices[slices.length - 1].y + 1) {
        break
      }

      if (isFirstSlice && isMultiSlice) {
        edgeBaseline = recordEdgeBandBaseline(scrollContainer, viewportW, viewportH)
      }

      // 每屏滚动后复扫（捕获初始 fixed、滚动后动态显现底栏、以及坐标纹丝不动的绝对定位栏）
      scanFloatingFixedElements(
        floatingRegistry,
        scrollContainer,
        viewportW,
        viewportH,
        i,
        edgeBaseline
      )

      let visibilityChanged = false
      for (const saved of floatingRegistry.values()) {
        if (saved.role === 'top-or-float') {
          if (!isFirstSlice) {
            hideElementStrong(saved)
            visibilityChanged = true
          }
        } else if (isMultiSlice) {
          if (isLastSlice) {
            restoreElementStyle(saved)
          } else {
            hideElementStrong(saved)
          }
          visibilityChanged = true
        }
      }

      if (visibilityChanged) {
        await waitPaint(35)
      }

      const dataUrl = await captureWithRetry()
      if (!dataUrl) {
        if (slices.length > 0) break
        throw new Error('Failed to capture viewport slice')
      }

      const img = await loadImage(dataUrl)
      slices.push({ y: actualY, img })
      onProgress?.(slices.length, rawSteps.length)
    }
  } finally {
    for (const saved of floatingRegistry.values()) {
      restoreElementStyle(saved)
    }
    document.documentElement.style.scrollBehavior = origDocScrollBehavior
    if (document.body) document.body.style.scrollBehavior = origBodyScrollBehavior
    if (scrollContainer) scrollContainer.style.scrollBehavior = origElemScrollBehavior
    setScrollY(target, origY)
    if (target.kind === 'window') {
      try {
        window.scrollTo({ top: origY, left: origX, behavior: 'instant' as ScrollBehavior })
      } catch {
        window.scrollTo(origX, origY)
      }
    }
  }

  if (slices.length === 0) {
    throw new Error('No slices captured')
  }

  const first = slices[0].img
  const scaleX = first.naturalWidth / viewportW
  const scaleY = first.naturalHeight / viewportH
  const rawDpr = Math.max(scaleX, scaleY, window.devicePixelRatio || 1)

  const lastSlice = slices[slices.length - 1]
  const bottomChromeH =
    target.kind === 'element'
      ? Math.max(0, viewportH - (target.rect.top + target.rect.height))
      : 0

  const stitchedLogicalHeight =
    target.kind === 'element'
      ? Math.max(
          viewportH,
          Math.round(target.rect.top + lastSlice.y + target.rect.height + bottomChromeH)
        )
      : Math.max(viewportH, lastSlice.y + viewportH)

  const safeDpr =
    stitchedLogicalHeight * rawDpr > maxCanvasHeight
      ? maxCanvasHeight / stitchedLogicalHeight
      : rawDpr

  // 像素层终极兜底：自动测出任何穿透 DOM 隐藏的重复固定顶栏/底栏（同时支持整页滚动与内部滚动容器，严格限定滚动列宽避免误采样侧边栏）
  const regionLeft = target.kind === 'element' ? target.rect.left : 0
  const regionWidth = target.kind === 'element' ? target.rect.width : viewportW
  const regionTop = target.kind === 'element' ? target.rect.top : 0
  const regionHeight = target.kind === 'element' ? target.rect.height : viewportH
  const pixelBands =
    slices.length >= 2
      ? detectRepeatedBandsAcrossSlices(
          slices,
          regionLeft,
          regionWidth,
          regionTop,
          regionHeight,
          viewportW,
          viewportH
        )
      : { topBand: 0, bottomBand: 0 }

  // 安全上限：裁切量绝不超过相邻屏的重叠区，保证正文零断层
  let minOverlap = regionHeight
  for (let i = 1; i < slices.length; i++) {
    const delta = slices[i].y - slices[i - 1].y
    minOverlap = Math.min(minOverlap, Math.max(0, regionHeight - delta))
  }
  const safeTopCrop = Math.min(pixelBands.topBand, Math.max(0, minOverlap - 2))
  const safeBottomCrop = Math.min(
    pixelBands.bottomBand,
    Math.max(0, minOverlap - safeTopCrop - 2)
  )

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(viewportW * safeDpr))
  canvas.height = Math.max(1, Math.round(stitchedLogicalHeight * safeDpr))

  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.scale(safeDpr, safeDpr)

    const bodyBg = document.body ? window.getComputedStyle(document.body).backgroundColor : ''
    const htmlBg = window.getComputedStyle(document.documentElement).backgroundColor
    const fillBg =
      bodyBg && bodyBg !== 'rgba(0, 0, 0, 0)' && bodyBg !== 'transparent'
        ? bodyBg
        : htmlBg && htmlBg !== 'rgba(0, 0, 0, 0)' && htmlBg !== 'transparent'
          ? htmlBg
          : '#ffffff'
    ctx.fillStyle = fillBg
    ctx.fillRect(0, 0, viewportW, stitchedLogicalHeight)

    if (target.kind === 'window') {
      for (let i = 0; i < slices.length; i++) {
        const slice = slices[i]
        const cropTop = i === 0 ? 0 : safeTopCrop
        const cropBottom = i === slices.length - 1 ? 0 : safeBottomCrop
        const drawH = Math.max(1, viewportH - cropTop - cropBottom)

        ctx.drawImage(
          slice.img,
          0,
          cropTop * scaleY,
          slice.img.naturalWidth,
          drawH * scaleY,
          0,
          slice.y + cropTop,
          viewportW,
          drawH
        )
      }
    } else {
      const topPlusContainerH = Math.min(
        viewportH,
        target.rect.top + target.rect.height - (slices.length > 1 ? safeBottomCrop : 0)
      )
      ctx.drawImage(
        slices[0].img,
        0,
        0,
        slices[0].img.naturalWidth,
        topPlusContainerH * scaleY,
        0,
        0,
        viewportW,
        topPlusContainerH
      )

      const { left, top, width, height } = target.rect
      const srcX = left * scaleX
      const srcW = width * scaleX

      for (let i = 1; i < slices.length; i++) {
        const slice = slices[i]
        const cropTop = safeTopCrop
        const cropBottom = i === slices.length - 1 ? 0 : safeBottomCrop
        const drawH = Math.max(1, height - cropTop - cropBottom)
        ctx.drawImage(
          slice.img,
          srcX,
          (top + cropTop) * scaleY,
          srcW,
          drawH * scaleY,
          left,
          top + slice.y + cropTop,
          width,
          drawH
        )
      }

      if (bottomChromeH > 2) {
        const chromeStartY = target.rect.top + target.rect.height
        ctx.drawImage(
          lastSlice.img,
          0,
          chromeStartY * scaleY,
          lastSlice.img.naturalWidth,
          bottomChromeH * scaleY,
          0,
          stitchedLogicalHeight - bottomChromeH,
          viewportW,
          bottomChromeH
        )
      }
    }
  }

  return {
    canvas,
    logicalWidth: viewportW,
    logicalHeight: stitchedLogicalHeight,
    dpr: safeDpr,
    slicesCaptured: slices.length,
  }
}
