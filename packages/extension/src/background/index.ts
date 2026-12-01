/**
 * Background Service Worker
 * 每个 Tab 独立状态管理 + 按需动态注入（Zero Idle Footprint）+ 跨浏览器 Side Panel 兼容 + 全局快捷键 + 取色历史持久化
 */

import type { PickedColorEntry } from '@/types'
import { ensureContentInjected } from './injector'

const ICONS = {
  default: {
    16: 'icons/icon-16.png',
    32: 'icons/icon-32.png',
    48: 'icons/icon-48.png',
    128: 'icons/icon-128.png',
  },
  active: {
    16: 'icons/icon-16-active.png',
    32: 'icons/icon-32-active.png',
    48: 'icons/icon-48-active.png',
    128: 'icons/icon-128-active.png',
  },
}

const COLOR_HISTORY_KEY = 'gripper_color_history'
const MAX_COLOR_HISTORY = 24

// Firefox sidebarAction 运行时兼容类型
interface FirefoxBrowserAPI {
  sidebarAction?: {
    open?: () => Promise<void>
  }
}

async function getTabState(tabId: number): Promise<boolean> {
  const key = `tabState_${tabId}`
  const result = await chrome.storage.session.get([key])
  return (result[key] as boolean | undefined) ?? false
}

async function setTabState(tabId: number, enabled: boolean) {
  const key = `tabState_${tabId}`
  await chrome.storage.session.set({ [key]: enabled })
  // 同步写入 local 触发 SidePanel 即时响应
  await chrome.storage.local.set({ [`tabEnabled_${tabId}`]: enabled })
}

async function clearTabState(tabId: number) {
  await chrome.storage.session.remove([`tabState_${tabId}`])
  await chrome.storage.local.remove([
    `selectedElementInfo_${tabId}`,
    `designSystem_${tabId}`,
    `a11yReport_${tabId}`,
    `tabEnabled_${tabId}`,
  ])
}

async function updateTabIcon(tabId: number, enabled: boolean) {
  const icons = enabled ? ICONS.active : ICONS.default
  const iconPath = {
    16: chrome.runtime.getURL(icons[16]),
    32: chrome.runtime.getURL(icons[32]),
    48: chrome.runtime.getURL(icons[48]),
    128: chrome.runtime.getURL(icons[128]),
  }
  try {
    await chrome.action.setIcon({ tabId, path: iconPath })
  } catch (error) {
    console.error(`[Gripper] Failed to update icon for tab ${tabId}:`, error)
  }
}

// 仅首次安装写入默认配置，避免版本更新覆盖用户设置
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({ theme: 'system', showQuickCard: true })
  }
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {})
  }
})

// 全局快捷键唤醒（Alt+Shift+G）
if (chrome.commands?.onCommand) {
  chrome.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-gripper') return
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab?.id) return
    const current = await getTabState(tab.id)
    await handleToggleExtension(tab.id, !current, () => {}, true)
  })
}

// 监听 tab 关闭，彻底清理 session 与 local 状态（防止 storage 泄漏）
chrome.tabs.onRemoved.addListener((tabId) => {
  void clearTabState(tabId)
})

// 页面导航加载完成后，对已启用 Gripper 的标签页自动按需重新注入并恢复激活态
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (changeInfo.status === 'complete') {
    const wasEnabled = await getTabState(tabId)
    if (wasEnabled) {
      const injected = await ensureContentInjected(tabId)
      if (!injected.ok) {
        // 导航到浏览器受限页（chrome:// 等）时同步复位开关与图标
        await setTabState(tabId, false)
        await updateTabIcon(tabId, false)
        return
      }
      try {
        await chrome.tabs.sendMessage(tabId, { type: 'ENABLE_EXTENSION' })
        await updateTabIcon(tabId, true)
      } catch {
        await setTabState(tabId, false)
        await updateTabIcon(tabId, false)
      }
    }
  }
})

// 切换标签页同步图标
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const enabled = await getTabState(tabId)
  await updateTabIcon(tabId, enabled)
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'TOGGLE_EXTENSION':
      void handleToggleExtension(message.tabId, message.payload, sendResponse, true)
      return true
    case 'DISABLE_EXTENSION':
      if (sender.tab?.id) {
        void handleToggleExtension(sender.tab.id, false, sendResponse, false)
      } else {
        sendResponse({ success: false, error: 'No tab id' })
      }
      return true
    case 'GET_TAB_STATE':
      void handleGetTabState(message.tabId, sendResponse)
      return true
    case 'GET_STATE':
      void handleGetState(message.tabId, sendResponse)
      return true
    case 'THEME_CHANGE':
      void handleBroadcastSetting('theme', 'THEME_CHANGED', { theme: message.payload }, sendResponse)
      return true
    case 'LOCALE_CHANGE':
      void handleBroadcastSetting('locale', 'LOCALE_CHANGED', { locale: message.payload }, sendResponse)
      return true
    case 'QUICK_CARD_CHANGE':
      void handleBroadcastSetting(
        'showQuickCard',
        'QUICK_CARD_CHANGED',
        { showQuickCard: message.payload },
        sendResponse
      )
      return true
    case 'OPEN_SIDE_PANEL':
      void handleOpenSidePanel(
        message.tabId ?? sender.tab?.id,
        sendResponse,
        Boolean(message.enableIfNeeded)
      )
      return true
    case 'CLOSE_SIDEPANEL':
    case 'CLOSE_SIDE_PANEL':
      if (message.tabId) {
        void chrome.storage.local.remove([`selectedElementInfo_${message.tabId}`])
      }
      sendResponse({ success: true })
      return true
    case 'ELEMENT_SELECTED':
      void handleElementSelected(sender.tab?.id, message.payload, sendResponse)
      return true
    case 'DESIGN_SYSTEM_SCANNED':
      if (sender.tab?.id) {
        void chrome.storage.local
          .set({ [`designSystem_${sender.tab.id}`]: message.payload })
          .then(() => sendResponse({ success: true }))
          .catch((error) => sendResponse({ success: false, error: String(error) }))
        return true
      }
      sendResponse({ success: false, error: 'No tab id' })
      return false
    case 'A11Y_SCANNED':
      if (sender.tab?.id) {
        void chrome.storage.local
          .set({ [`a11yReport_${sender.tab.id}`]: message.payload })
          .then(() => sendResponse({ success: true }))
          .catch((error) => sendResponse({ success: false, error: String(error) }))
        return true
      }
      sendResponse({ success: false, error: 'No tab id' })
      return false
    case 'GET_SELECTED_ELEMENT':
      void handleGetSelectedElement(message.tabId, sendResponse)
      return true
    case 'SAVE_PICKED_COLOR':
      void handleSavePickedColor(message.payload as PickedColorEntry, sendResponse)
      return true
    case 'CLEAR_COLOR_HISTORY':
      void chrome.storage.local.set({ [COLOR_HISTORY_KEY]: [] }).then(() => {
        sendResponse({ success: true })
      })
      return true
    case 'CAPTURE_FOR_EYEDROPPER':
      void handleCaptureVisibleTab(sender.tab?.windowId, sendResponse)
      return true
    case 'TAKE_SCREENSHOT':
      void handleTakeScreenshot(sender.tab?.id, sender.tab?.windowId, message.payload, sendResponse)
      return true
    case 'DOWNLOAD_SCREENSHOT':
      void handleDownloadScreenshot(message.payload, sendResponse)
      return true
    default:
      sendResponse({ success: false, error: 'Unknown message type' })
      return false
  }
})

async function handleToggleExtension(
  tabId: number,
  enabled: boolean,
  sendResponse: (response: unknown) => void,
  shouldNotifyTab: boolean = true
) {
  if (!tabId) {
    sendResponse({ success: false, error: 'No tab id' })
    return
  }

  if (enabled) {
    // 按需动态注入：仅当用户主动开启当前 Tab 时加载内容脚本与框架探测桥
    const injected = await ensureContentInjected(tabId)
    if (!injected.ok) {
      await setTabState(tabId, false)
      await updateTabIcon(tabId, false)
      sendResponse({
        success: false,
        restricted: Boolean(injected.restricted),
        error: injected.error || 'Unable to inject content script on this page',
      })
      return
    }
  }

  await setTabState(tabId, enabled)
  await updateTabIcon(tabId, enabled)

  if (!enabled) {
    await chrome.storage.local.remove([`selectedElementInfo_${tabId}`])
  }

  if (shouldNotifyTab) {
    try {
      await chrome.tabs.sendMessage(tabId, {
        type: enabled ? 'ENABLE_EXTENSION' : 'DISABLE_EXTENSION',
      })
    } catch (error) {
      if (enabled) {
        await setTabState(tabId, false)
        await updateTabIcon(tabId, false)
        sendResponse({
          success: false,
          restricted: true,
          error: error instanceof Error ? error.message : String(error),
        })
        return
      }
    }
  }

  sendResponse({ success: true })
}

async function handleGetTabState(tabId: number, sendResponse: (response: unknown) => void) {
  const enabled = await getTabState(tabId)
  sendResponse({ success: true, data: { enabled } })
}

async function handleGetState(tabId: number | undefined, sendResponse: (response: unknown) => void) {
  const storage = await chrome.storage.local.get(['theme', 'locale', 'showQuickCard'])
  const enabled = tabId ? await getTabState(tabId) : false
  const selectedElementInfo = tabId
    ? (await chrome.storage.local.get([`selectedElementInfo_${tabId}`]))[`selectedElementInfo_${tabId}`]
    : null
  sendResponse({
    success: true,
    data: {
      enabled,
      theme: storage.theme ?? 'system',
      locale: storage.locale,
      showQuickCard: storage.showQuickCard ?? true,
      selectedElementInfo,
    },
  })
}

async function handleBroadcastSetting(
  storageKey: string,
  eventType: string,
  payload: Record<string, unknown>,
  sendResponse: (response: unknown) => void
) {
  await chrome.storage.local.set({ [storageKey]: Object.values(payload)[0] })
  const tabs = await chrome.tabs.query({})
  for (const tab of tabs) {
    if (tab.id) {
      try {
        await chrome.tabs.sendMessage(tab.id, { type: eventType, payload })
      } catch {
        // Tab without content script
      }
    }
  }
  sendResponse({ success: true })
}

async function handleOpenSidePanel(
  tabId: number | undefined,
  sendResponse: (response: unknown) => void,
  enableIfNeeded = false
) {
  if (!tabId) {
    sendResponse({ success: false, error: 'No tab id' })
    return
  }
  try {
    // 先在用户手势生命周期内立即唤起侧边栏，避免等待脚本注入导致手势过期
    let opened = false
    if (chrome.sidePanel?.open) {
      await chrome.sidePanel.open({ tabId })
      opened = true
    } else {
      const firefoxApi = (globalThis as unknown as { browser?: FirefoxBrowserAPI }).browser
      if (firefoxApi?.sidebarAction?.open) {
        await firefoxApi.sidebarAction.open()
        opened = true
      }
    }

    if (!opened) {
      sendResponse({ success: false, error: 'Side panel API not supported in this browser' })
      return
    }

    if (enableIfNeeded) {
      const alreadyEnabled = await getTabState(tabId)
      if (!alreadyEnabled) {
        await new Promise<void>((resolve) => {
          void handleToggleExtension(tabId, true, () => resolve(), true)
        })
      }
    }

    sendResponse({ success: true })
  } catch (error) {
    console.error('[Gripper] Failed to open side panel:', error)
    sendResponse({ success: false, error: String(error) })
  }
}

async function handleElementSelected(
  tabId: number | undefined,
  payload: unknown,
  sendResponse: (response: unknown) => void
) {
  if (tabId) {
    await chrome.storage.local.set({ [`selectedElementInfo_${tabId}`]: payload })
  }
  sendResponse({ success: true })
}

async function handleGetSelectedElement(
  tabId: number | undefined,
  sendResponse: (response: unknown) => void
) {
  if (!tabId) {
    sendResponse({ success: true, data: null })
    return
  }
  const result = await chrome.storage.local.get([`selectedElementInfo_${tabId}`])
  sendResponse({ success: true, data: result[`selectedElementInfo_${tabId}`] })
}

async function handleSavePickedColor(
  entry: PickedColorEntry,
  sendResponse: (response: unknown) => void
) {
  try {
    const result = await chrome.storage.local.get([COLOR_HISTORY_KEY])
    const existing = Array.isArray(result[COLOR_HISTORY_KEY])
      ? (result[COLOR_HISTORY_KEY] as PickedColorEntry[])
      : []
    const deduped = [entry, ...existing.filter((item) => item.hex !== entry.hex)].slice(
      0,
      MAX_COLOR_HISTORY
    )
    await chrome.storage.local.set({ [COLOR_HISTORY_KEY]: deduped })
    sendResponse({ success: true, data: deduped })
  } catch (error) {
    sendResponse({ success: false, error: String(error) })
  }
}

async function handleCaptureVisibleTab(
  windowId: number | undefined,
  sendResponse: (response: unknown) => void
) {
  if (!windowId) {
    sendResponse({ success: false, error: 'No window id' })
    return
  }

  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' })
    sendResponse({ success: true, data: dataUrl })
  } catch (error) {
    console.error('[Gripper] Capture visible tab failed:', error)
    sendResponse({ success: false, error: String(error) })
  }
}

async function handleTakeScreenshot(
  tabId: number | undefined,
  windowId: number | undefined,
  payload: { rect: { x: number; y: number; width: number; height: number } | null },
  sendResponse: (response: unknown) => void
) {
  if (!windowId || !tabId) {
    sendResponse({ success: false, error: 'No window id or tab id' })
    return
  }

  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' })
    sendResponse({ success: true, dataUrl, hasRect: !!payload?.rect })
  } catch (error) {
    console.error('[Gripper] Screenshot capture failed:', error)
    sendResponse({ success: false, error: String(error) })
  }
}

async function handleDownloadScreenshot(
  payload: { dataUrl: string; filename: string },
  sendResponse: (response: unknown) => void
) {
  try {
    if (!chrome.downloads) {
      throw new Error('chrome.downloads API is not available')
    }
    await downloadImage(payload.dataUrl, payload.filename)
    sendResponse({ success: true })
  } catch (error) {
    console.error('[Gripper] Screenshot download failed:', error)
    sendResponse({ success: false, error: String(error) })
  }
}

function downloadImage(dataUrl: string, filename: string): Promise<number> {
  return new Promise((resolve, reject) => {
    chrome.downloads.download(
      {
        url: dataUrl,
        filename,
        saveAs: false,
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError)
        } else {
          resolve(downloadId)
        }
      }
    )
  })
}

export {}
