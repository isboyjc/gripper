import { describe, it, expect } from 'vitest'
import { generateSelector, getBoxModel, analyzeElement } from '@/lib/domAnalyzer'

describe('lib/domAnalyzer', () => {
  it('generates tag#id selector cleanly without omitting tagName', () => {
    const el = document.createElement('section')
    el.id = 'hero'
    expect(generateSelector(el)).toBe('section#hero')

    const el2 = document.createElement('div')
    el2.className = 'card primary shadow extra'
    expect(generateSelector(el2)).toBe('div.card.primary.shadow')
  })

  it('computes content-box size by subtracting border and padding from bounding rect', () => {
    const el = document.createElement('div')
    el.style.padding = '10px 20px'
    el.style.border = '2px solid black'
    el.getBoundingClientRect = () =>
      ({ width: 200, height: 100, top: 0, left: 0, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => {} }) as DOMRect
    document.body.appendChild(el)

    const box = getBoxModel(el)
    // content width = 200 - 2*2 - 20*2 = 156, height = 100 - 2*2 - 10*2 = 76
    expect(box.content.width).toBe(156)
    expect(box.content.height).toBe(76)
    el.remove()
  })

  it('collects ancestors with ancestorOffset, children with childIndex, and filters 1x1 tracking pixels', () => {
    const wrapper = document.createElement('section')
    wrapper.id = 'wrapper'
    const card = document.createElement('div')
    card.className = 'card'
    card.style.color = 'rgb(15, 23, 42)'
    card.style.backgroundColor = 'rgb(255, 255, 255)'

    const heading = document.createElement('h2')
    heading.textContent = 'Hello Gripper'

    const tracker = document.createElement('img')
    tracker.src = 'https://example.com/pixel.gif'
    Object.defineProperty(tracker, 'naturalWidth', { value: 1 })
    Object.defineProperty(tracker, 'naturalHeight', { value: 1 })

    const photo = document.createElement('img')
    photo.src = 'https://example.com/photo.png'
    Object.defineProperty(photo, 'naturalWidth', { value: 400 })
    Object.defineProperty(photo, 'naturalHeight', { value: 300 })

    card.appendChild(heading)
    card.appendChild(tracker)
    card.appendChild(photo)
    wrapper.appendChild(card)
    document.body.appendChild(wrapper)

    const info = analyzeElement(card)
    expect(info.selector).toBe('div.card')
    expect(info.ancestors?.some((a) => a.id === 'wrapper' && a.ancestorOffset === 1)).toBe(true)
    expect(info.children?.[0]).toMatchObject({ tagName: 'h2', childIndex: 0 })
    expect(info.assets?.some((a) => a.url.includes('pixel.gif'))).toBe(false)
    expect(info.assets?.some((a) => a.url.includes('photo.png'))).toBe(true)
    expect(info.contrast?.aa).toBe(true)

    wrapper.remove()
  })
})
