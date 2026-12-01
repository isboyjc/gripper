import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  CONTENT_SCRIPT_FILE,
  PAGE_BRIDGE_FILE,
  ensureContentInjected,
  isRestrictedTabUrl,
} from '@/background/injector'

describe('background dynamic injector', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(chrome.tabs as unknown as Record<string, unknown>).get = vi.fn(async () => ({
      id: 1,
      url: 'https://example.com',
    }))
    ;(chrome as unknown as Record<string, unknown>).scripting = {
      executeScript: vi.fn(async () => []),
    }
  })

  it('recognizes browser restricted URLs accurately', () => {
    expect(isRestrictedTabUrl('chrome://extensions')).toBe(true)
    expect(isRestrictedTabUrl('edge://settings')).toBe(true)
    expect(isRestrictedTabUrl('about:blank')).toBe(true)
    expect(isRestrictedTabUrl('https://chromewebstore.google.com/detail/xyz')).toBe(true)
    expect(isRestrictedTabUrl('https://addons.mozilla.org/en-US/firefox/')).toBe(true)
    expect(isRestrictedTabUrl('https://gripper.isboyjc.com')).toBe(false)
    expect(isRestrictedTabUrl('http://localhost:3000')).toBe(false)
  })

  it('short-circuits without injecting if content script already responds to GET_STATUS', async () => {
    vi.mocked(chrome.tabs.sendMessage).mockResolvedValueOnce({ success: true } as never)

    const res = await ensureContentInjected(10)
    expect(res).toEqual({ ok: true, alreadyInjected: true })
    expect(chrome.scripting.executeScript).not.toHaveBeenCalled()
  })

  it('injects isolated content script + MAIN world pageBridge on demand and deduplicates concurrent calls', async () => {
    vi.mocked(chrome.tabs.sendMessage).mockRejectedValue(new Error('No receiving end'))

    let resolveFirst!: () => void
    const pendingScript = new Promise<void>((r) => {
      resolveFirst = r
    })
    const executeScript = vi
      .fn()
      .mockImplementationOnce(() => pendingScript)
      .mockResolvedValueOnce([])
    ;(chrome as unknown as Record<string, unknown>).scripting = { executeScript }

    const p1 = ensureContentInjected(42)
    const p2 = ensureContentInjected(42)
    resolveFirst()

    const [r1, r2] = await Promise.all([p1, p2])
    expect(r1).toEqual({ ok: true, alreadyInjected: false })
    expect(r2).toEqual({ ok: true, alreadyInjected: false })
    expect(executeScript).toHaveBeenCalledTimes(2)
    expect(executeScript).toHaveBeenNthCalledWith(1, {
      target: { tabId: 42 },
      files: [CONTENT_SCRIPT_FILE],
    })
    expect(executeScript).toHaveBeenNthCalledWith(2, {
      target: { tabId: 42 },
      files: [PAGE_BRIDGE_FILE],
      world: 'MAIN',
    })
  })

  it('returns restricted error on chrome:// tabs without calling executeScript', async () => {
    vi.mocked(chrome.tabs.sendMessage).mockRejectedValue(new Error('No receiving end'))
    ;(chrome.tabs as unknown as Record<string, unknown>).get = vi.fn(async () => ({
      id: 7,
      url: 'chrome://settings',
    }))

    const res = await ensureContentInjected(7)
    expect(res.ok).toBe(false)
    expect(res.restricted).toBe(true)
    expect(chrome.scripting.executeScript).not.toHaveBeenCalled()
  })

  it('still succeeds if MAIN world bridge injection fails (strict CSP / fallback)', async () => {
    vi.mocked(chrome.tabs.sendMessage).mockRejectedValue(new Error('No receiving end'))
    const executeScript = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('MAIN world unsupported'))
    ;(chrome as unknown as Record<string, unknown>).scripting = { executeScript }

    const res = await ensureContentInjected(99)
    expect(res).toEqual({ ok: true, alreadyInjected: false })
  })
})
