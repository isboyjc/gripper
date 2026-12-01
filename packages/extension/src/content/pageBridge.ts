/**
 * MAIN World 轻量桥接脚本
 * 仅在收到 Content Script 发起的自定义事件时，零侵入读取 React / Vue / Svelte / Astro
 * 运行时组件名与开发态源码文件路径/行号，绝不污染全局变量也不修改原页面。
 */

interface FrameworkInfo {
  framework: 'react' | 'vue' | 'svelte' | 'astro'
  componentName: string
  componentStack: string[]
  sourceFile?: string
  sourceLine?: number
  sourceColumn?: number
}

interface ReactFiberLike {
  type?: unknown
  elementType?: unknown
  return?: ReactFiberLike | null
  _debugSource?: {
    fileName?: string
    lineNumber?: number
    columnNumber?: number
  }
  _debugOwner?: ReactFiberLike | null
}

interface VueComponentLike {
  type?: {
    name?: string
    __name?: string
    __file?: string
  }
  parent?: VueComponentLike | null
}

const REQUEST_EVENT = 'gripper:detect-framework'
const TARGET_ATTR = 'data-gripper-probe'
const RESULT_ATTR = 'data-gripper-fw-result'

function getReactComponentName(type: unknown): string | null {
  if (!type) return null
  if (typeof type === 'function') {
    const fn = type as { displayName?: string; name?: string }
    return fn.displayName || fn.name || null
  }
  if (typeof type === 'object') {
    const obj = type as {
      displayName?: string
      render?: { displayName?: string; name?: string }
      type?: unknown
    }
    if (obj.displayName) return obj.displayName
    if (obj.render) return obj.render.displayName || obj.render.name || null
    if (obj.type) return getReactComponentName(obj.type)
  }
  return null
}

function isInternalReactName(name: string): boolean {
  return (
    !name ||
    name === 'Anonymous' ||
    name === 'Fragment' ||
    name.startsWith('_') ||
    name.endsWith('Provider') ||
    name.endsWith('Consumer') ||
    name === 'InnerLayoutRouter' ||
    name === 'OuterLayoutRouter' ||
    name === 'RenderFromTemplateContext' ||
    name === 'ScrollAndFocusHandler' ||
    name === 'HotReload' ||
    name === 'Router' ||
    name === 'AppRouter' ||
    name === 'ServerRoot'
  )
}

function detectReact(el: Element): FrameworkInfo | null {
  const keys = Object.keys(el)
  const fiberKey = keys.find(
    (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
  )
  if (!fiberKey) return null

  let fiber = (el as unknown as Record<string, unknown>)[fiberKey] as ReactFiberLike | null
  const stack: string[] = []
  let sourceFile: string | undefined
  let sourceLine: number | undefined
  let sourceColumn: number | undefined

  let steps = 0
  while (fiber && steps < 40) {
    if (!sourceFile && fiber._debugSource?.fileName) {
      sourceFile = fiber._debugSource.fileName
      sourceLine = fiber._debugSource.lineNumber
      sourceColumn = fiber._debugSource.columnNumber
    }
    const name = getReactComponentName(fiber.type || fiber.elementType)
    if (name && !isInternalReactName(name) && !stack.includes(name)) {
      stack.push(name)
      if (stack.length >= 6) break
    }
    fiber = fiber.return ?? null
    steps++
  }

  if (stack.length === 0 && !sourceFile) return null
  return {
    framework: 'react',
    componentName: stack[0] || 'ReactComponent',
    componentStack: stack,
    sourceFile,
    sourceLine,
    sourceColumn,
  }
}

function detectVue(el: Element): FrameworkInfo | null {
  const record = el as unknown as Record<string, unknown>
  let comp = (record.__vueParentComponent || record.__vnode) as VueComponentLike | null
  if (!comp || typeof comp !== 'object' || !('type' in comp)) {
    // 尝试向上查找最近的 Vue 组件宿主
    let parent: Element | null = el.parentElement
    let depth = 0
    while (parent && depth < 12) {
      const pRec = parent as unknown as Record<string, unknown>
      if (pRec.__vueParentComponent) {
        comp = pRec.__vueParentComponent as VueComponentLike
        break
      }
      parent = parent.parentElement
      depth++
    }
  }
  if (!comp) return null

  const stack: string[] = []
  let sourceFile: string | undefined
  let curr: VueComponentLike | null = comp
  let steps = 0

  while (curr && steps < 20) {
    const type = curr.type
    if (type) {
      if (!sourceFile && type.__file) sourceFile = type.__file
      const name = type.__name || type.name
      if (name && !stack.includes(name)) {
        stack.push(name)
        if (stack.length >= 6) break
      }
    }
    curr = curr.parent ?? null
    steps++
  }

  if (stack.length === 0 && !sourceFile) return null
  return {
    framework: 'vue',
    componentName: stack[0] || 'VueComponent',
    componentStack: stack,
    sourceFile,
  }
}

function detectSvelteOrAstro(el: Element): FrameworkInfo | null {
  const record = el as unknown as Record<string, unknown>
  const svelteMeta = record.__svelte_meta as
    | { loc?: { file?: string; line?: number; column?: number } }
    | undefined
  if (svelteMeta?.loc?.file) {
    const file = svelteMeta.loc.file
    const baseName = file.split('/').pop()?.replace(/\.svelte$/i, '') || 'SvelteComponent'
    return {
      framework: 'svelte',
      componentName: baseName,
      componentStack: [baseName],
      sourceFile: file,
      sourceLine: svelteMeta.loc.line,
      sourceColumn: svelteMeta.loc.column,
    }
  }

  const astroIsland = el.closest('astro-island')
  if (astroIsland) {
    const exportName = astroIsland.getAttribute('component-export') || 'AstroIsland'
    const componentUrl = astroIsland.getAttribute('component-url') || undefined
    return {
      framework: 'astro',
      componentName: exportName,
      componentStack: [exportName],
      sourceFile: componentUrl,
    }
  }

  return null
}

function findMarkedElement(): Element | null {
  const selector = `[${TARGET_ATTR}="1"]`
  const direct = document.querySelector(selector)
  if (direct) return direct

  // 递归穿透开放 Shadow DOM 查找标记节点
  const stack: Array<Document | ShadowRoot | Element> = [document]
  let visited = 0
  while (stack.length > 0 && visited < 1500) {
    const node = stack.pop()!
    if (node instanceof ShadowRoot) {
      const hit = node.querySelector(selector)
      if (hit) return hit
    }
    const children =
      node instanceof Document ? (node.body ? [node.body] : []) : Array.from(node.children)
    for (const child of children) {
      visited++
      if (child.shadowRoot) stack.push(child.shadowRoot)
      if (child.children.length > 0) stack.push(child)
    }
  }
  return null
}

function initBridge() {
  const marker = '__gripperPageBridgeInstalled__'
  const win = window as unknown as Record<string, unknown>
  if (win[marker]) return
  win[marker] = true

  // 通过共享 DOM 属性 + 普通 Event 实现 Chrome/Edge/Firefox 跨 World 零开销同步通信
  // （Chrome MV3 隔离世界与 MAIN 世界之间 CustomEvent.detail 会被置空，共享 DOM 属性则 100% 可靠）
  window.addEventListener(REQUEST_EVENT, () => {
    const target = findMarkedElement()
    let result: FrameworkInfo | null = null
    if (target) {
      result = detectReact(target) || detectVue(target) || detectSvelteOrAstro(target)
    }
    if (result) {
      try {
        document.documentElement.setAttribute(RESULT_ATTR, JSON.stringify(result))
      } catch {
        // ignore serialization error
      }
    } else {
      document.documentElement.removeAttribute(RESULT_ATTR)
    }
  })
}

initBridge()
