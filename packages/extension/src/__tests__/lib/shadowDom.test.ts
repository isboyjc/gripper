import { describe, it, expect, beforeEach } from 'vitest'
import {
  isGripperNode,
  getDeepEventTarget,
  getLogicalParent,
  getLogicalChildren,
  isInShadowDom,
  queryAllDeep,
} from '@/lib/shadowDom'

describe('shadowDom utilities', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('identifies Gripper own host and internal Shadow DOM nodes', () => {
    const gripperHost = document.createElement('div')
    gripperHost.id = 'gripper-root'
    const shadow = gripperHost.attachShadow({ mode: 'open' })
    const btn = document.createElement('button')
    shadow.appendChild(btn)
    document.body.appendChild(gripperHost)

    const pageDiv = document.createElement('div')
    document.body.appendChild(pageDiv)

    expect(isGripperNode(gripperHost)).toBe(true)
    expect(isGripperNode(btn)).toBe(true)
    expect(isGripperNode(pageDiv)).toBe(false)
    expect(isGripperNode(null)).toBe(false)
  })

  it('penetrates open Shadow DOM for parent/child logical traversal', () => {
    const host = document.createElement('custom-card')
    const shadow = host.attachShadow({ mode: 'open' })
    const styleEl = document.createElement('style')
    const wrapper = document.createElement('section')
    const title = document.createElement('h3')
    title.textContent = 'Shadow Title'
    wrapper.appendChild(title)
    shadow.appendChild(styleEl)
    shadow.appendChild(wrapper)
    document.body.appendChild(host)

    expect(isInShadowDom(host)).toBe(false)
    expect(isInShadowDom(wrapper)).toBe(true)
    expect(isInShadowDom(title)).toBe(true)

    // Stepping up across ShadowRoot returns host
    expect(getLogicalParent(title)).toBe(wrapper)
    expect(getLogicalParent(wrapper)).toBe(host)
    expect(getLogicalParent(host)).toBe(document.body)

    // Stepping down from host enters open shadowRoot and skips <style>
    expect(getLogicalChildren(host)).toEqual([wrapper])
    expect(getLogicalChildren(wrapper)).toEqual([title])
  })

  it('extracts deepest non-Gripper element from composedPath', () => {
    const host = document.createElement('x-widget')
    const shadow = host.attachShadow({ mode: 'open' })
    const innerBtn = document.createElement('button')
    shadow.appendChild(innerBtn)
    document.body.appendChild(host)

    const fakeEvent = {
      target: host,
      composedPath: () => [innerBtn, shadow, host, document.body, document, window],
    } as unknown as Event

    expect(getDeepEventTarget(fakeEvent)).toBe(innerBtn)

    // Events inside #gripper-root must be ignored
    const gripperHost = document.createElement('div')
    gripperHost.id = 'gripper-root'
    const gripperShadow = gripperHost.attachShadow({ mode: 'open' })
    const gripperBtn = document.createElement('button')
    gripperShadow.appendChild(gripperBtn)
    document.body.appendChild(gripperHost)

    const gripperEvent = {
      target: gripperHost,
      composedPath: () => [gripperBtn, gripperShadow, gripperHost, document.body],
    } as unknown as Event

    expect(getDeepEventTarget(gripperEvent)).toBeNull()
  })

  it('queries all deep nodes across open Shadow DOM while excluding #gripper-root', () => {
    const host = document.createElement('x-dialog')
    const shadow = host.attachShadow({ mode: 'open' })
    const shadowInner = document.createElement('p')
    shadowInner.className = 'shadow-target'
    shadow.appendChild(shadowInner)

    const gripperRoot = document.createElement('div')
    gripperRoot.id = 'gripper-root'
    const gripperChild = document.createElement('span')
    gripperRoot.appendChild(gripperChild)

    document.body.appendChild(host)
    document.body.appendChild(gripperRoot)

    const all = queryAllDeep(document, 200)
    expect(all).toContain(host)
    expect(all).toContain(shadowInner)
    expect(all).not.toContain(gripperRoot)
    expect(all).not.toContain(gripperChild)
  })
})
