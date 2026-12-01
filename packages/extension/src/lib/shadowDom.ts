/**
 * 开放 Shadow DOM 穿透工具集
 * 支持 Web Components（YouTube、GitHub、Shoelace、Lit 等）内部节点无缝审查与层级遍历
 */

/**
 * 判断元素或事件路径是否属于 Gripper 自身 UI
 */
export function isGripperNode(node: EventTarget | null | undefined): boolean {
  if (!node || !(node instanceof Node)) return false
  if (node instanceof Element) {
    if (
      node.id === 'gripper-root' ||
      node.hasAttribute('data-gripper-ignore') ||
      node.closest('#gripper-root, [data-gripper-ignore]')
    ) {
      return true
    }
  }
  const root = node.getRootNode()
  if (root instanceof ShadowRoot && root.host?.id === 'gripper-root') {
    return true
  }
  return false
}

/**
 * 从事件中提取真实最深层目标元素（自动穿透开放 Shadow DOM）
 */
export function getDeepEventTarget(e: Event): Element | null {
  const path = typeof e.composedPath === 'function' ? e.composedPath() : []
  if (path.length > 0) {
    for (const item of path) {
      if (item instanceof Element && item.id === 'gripper-root') {
        return null
      }
    }
    for (const item of path) {
      if (item instanceof Element) {
        return isGripperNode(item) ? null : item
      }
    }
  }

  const target = e.target
  if (target instanceof Element && !isGripperNode(target)) {
    return target
  }
  return null
}

/**
 * 按视口坐标递归穿透开放 Shadow DOM 获取最深层元素
 */
export function deepElementFromPoint(x: number, y: number): Element | null {
  let current: Element | null = document.elementFromPoint(x, y)
  let guard = 0
  while (current && current.shadowRoot && guard < 12) {
    if (current.id === 'gripper-root') return null
    const inner = current.shadowRoot.elementFromPoint(x, y)
    if (!inner || inner === current) break
    current = inner
    guard++
  }
  if (!current || isGripperNode(current)) return null
  return current
}

/**
 * 获取逻辑父元素（当处于 ShadowRoot 顶层时自动跨越边界返回 Shadow Host）
 */
export function getLogicalParent(element: Element): Element | null {
  if (element.parentElement) return element.parentElement
  const root = element.getRootNode()
  if (root instanceof ShadowRoot && root.host && root.host.id !== 'gripper-root') {
    return root.host
  }
  return null
}

/**
 * 获取逻辑直接子元素（如果元素拥有开放 ShadowRoot，优先展开其 Shadow 子节点）
 */
export function getLogicalChildren(element: Element): Element[] {
  const raw = element.shadowRoot
    ? Array.from(element.shadowRoot.children)
    : Array.from(element.children)
  return raw.filter((el) => {
    if (el.id === 'gripper-root') return false
    const tag = el.tagName.toLowerCase()
    return tag !== 'style' && tag !== 'script' && tag !== 'link' && tag !== 'slot'
  })
}

/**
 * 判断元素是否位于 Shadow DOM 内部
 */
export function isInShadowDom(element: Element): boolean {
  return element.getRootNode() instanceof ShadowRoot
}

/**
 * 递归按真实文档前序遍历（Pre-order DFS）文档与所有开放 Shadow DOM 内的元素
 * （带数量上限避免超大页面卡顿，并严格跳过 Gripper 自身与叠图层节点）
 */
export function queryAllDeep(
  root: Document | ShadowRoot | Element = document,
  maxNodes = 2000
): Element[] {
  const result: Element[] = []
  const stack: Array<Element> = []

  if (root instanceof Document) {
    if (root.body) stack.push(root.body)
  } else if (root instanceof ShadowRoot) {
    for (let i = root.children.length - 1; i >= 0; i--) {
      stack.push(root.children[i])
    }
  } else {
    stack.push(root)
  }

  while (stack.length > 0 && result.length < maxNodes) {
    const current = stack.pop()!
    if (current.id === 'gripper-root' || current.hasAttribute('data-gripper-ignore')) {
      continue
    }
    result.push(current)
    if (result.length >= maxNodes) break

    // 后入先出：先压 Light DOM 子节点（倒序），再压 Shadow DOM 子节点（倒序），弹出即严格文档正序
    for (let i = current.children.length - 1; i >= 0; i--) {
      stack.push(current.children[i])
    }
    if (current.shadowRoot) {
      for (let i = current.shadowRoot.children.length - 1; i >= 0; i--) {
        stack.push(current.shadowRoot.children[i])
      }
    }
  }

  return result
}
