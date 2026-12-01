/**
 * 按需动态注入引擎（Zero Idle Footprint）
 * - 未开启 Gripper 的标签页零 JS 注入、零 Shadow DOM、零内存占用
 * - 首次启用或已开启标签页刷新时，按需注入 ISOLATED 内容脚本与 MAIN 框架探测桥
 * - 内置同标签页并发去重锁与受限页面（chrome://、商店等）优雅降级
 */

export const CONTENT_SCRIPT_FILE = 'src/content/index.js'
export const PAGE_BRIDGE_FILE = 'src/content/pageBridge.js'

const RESTRICTED_URL_PREFIXES = [
  'chrome://',
  'chrome-extension://',
  'edge://',
  'about:',
  'moz-extension://',
  'devtools://',
  'view-source:',
]

export interface InjectionResult {
  ok: boolean
  alreadyInjected?: boolean
  restricted?: boolean
  error?: string
}

const inflightByTab = new Map<number, Promise<InjectionResult>>()

export function isRestrictedTabUrl(url?: string): boolean {
  if (!url) return false
  const lower = url.toLowerCase()
  if (RESTRICTED_URL_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return true
  }
  if (
    lower.startsWith('https://chrome.google.com/webstore') ||
    lower.startsWith('https://chromewebstore.google.com') ||
    lower.startsWith('https://addons.mozilla.org') ||
    lower.startsWith('https://microsoftedge.microsoft.com/addons')
  ) {
    return true
  }
  return false
}

async function pingContentScript(tabId: number): Promise<boolean> {
  try {
    const res = (await chrome.tabs.sendMessage(tabId, { type: 'GET_STATUS' })) as
      | { success?: boolean }
      | undefined
    return Boolean(res?.success)
  } catch {
    return false
  }
}

async function performInjection(tabId: number): Promise<InjectionResult> {
  // 1. 快速检测是否已注入（避免重复执行脚本）
  if (await pingContentScript(tabId)) {
    return { ok: true, alreadyInjected: true }
  }

  // 2. 提前识别浏览器受限页，避免无意义报错
  try {
    const tab = await chrome.tabs.get(tabId)
    if (isRestrictedTabUrl(tab?.url)) {
      return {
        ok: false,
        restricted: true,
        error: 'Restricted browser page',
      }
    }
  } catch {
    // 某些浏览器场景下 tabs.get 不可读 url，继续交给 scripting API 判定
  }

  if (!chrome.scripting?.executeScript) {
    return {
      ok: false,
      restricted: true,
      error: 'chrome.scripting API unavailable',
    }
  }

  // 3. 注入核心 ISOLATED 内容脚本
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: [CONTENT_SCRIPT_FILE],
    })
  } catch (error) {
    return {
      ok: false,
      restricted: true,
      error: error instanceof Error ? error.message : String(error),
    }
  }

  // 4. 最佳努力注入 MAIN world 框架探测桥（失败不影响主审查功能）
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: [PAGE_BRIDGE_FILE],
      world: 'MAIN',
    })
  } catch {
    // 严格 CSP 或不支持 world: 'MAIN' 的环境自动降级为无框架路径模式
  }

  return { ok: true, alreadyInjected: false }
}

/**
 * 确保指定标签页已加载 Gripper 内容脚本（内置同 Tab 并发去重）
 */
export function ensureContentInjected(tabId: number): Promise<InjectionResult> {
  const existing = inflightByTab.get(tabId)
  if (existing) return existing

  const task = performInjection(tabId).finally(() => {
    if (inflightByTab.get(tabId) === task) {
      inflightByTab.delete(tabId)
    }
  })
  inflightByTab.set(tabId, task)
  return task
}
