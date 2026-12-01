import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { useToolbarStore, getActualTheme } from '@/stores/toolbarStore'

/**
 * Content Script 入口（按需动态注入 + 幂等防重复安装）
 * 使用 Shadow DOM 强隔离样式，不影响原网页
 */

const CONTENT_INSTALLED_KEY = '__gripperContentInstalled__'

let root: Root | null = null
let host: HTMLDivElement | null = null
let shadow: ShadowRoot | null = null
let appContainer: HTMLDivElement | null = null
let styleElement: HTMLStyleElement | null = null

function syncShadowTheme() {
  const { theme } = useToolbarStore.getState()
  const actual = getActualTheme(theme)
  if (styleElement) {
    styleElement.textContent = getStyles(actual === 'dark')
  }
  if (appContainer) {
    appContainer.setAttribute('data-theme', actual)
  }
}

function syncHostVisibility(enabled: boolean) {
  if (!host) return
  host.style.display = enabled ? 'block' : 'none'
}

function init() {
  if (document.getElementById('gripper-root')) return

  host = document.createElement('div')
  host.id = 'gripper-root'
  host.setAttribute('data-gripper-root', 'true')
  host.style.display = 'none'
  host.style.position = 'fixed'
  host.style.top = '0'
  host.style.left = '0'
  host.style.width = '100%'
  host.style.height = '100%'
  host.style.pointerEvents = 'none'
  host.style.zIndex = '2147483647'

  shadow = host.attachShadow({ mode: 'open' })

  const isDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches
  styleElement = document.createElement('style')
  styleElement.textContent = getStyles(isDarkMode)
  shadow.appendChild(styleElement)

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', () => {
    syncShadowTheme()
  })

  appContainer = document.createElement('div')
  appContainer.className = 'gripper-container'
  appContainer.setAttribute('data-theme', isDarkMode ? 'dark' : 'light')
  shadow.appendChild(appContainer)

  const mountTarget = document.body || document.documentElement
  if (!mountTarget) return
  mountTarget.appendChild(host)

  // 订阅 Zustand store：自动同步宿主可见性与主题（彻底避免关闭时遗留 display: block）
  useToolbarStore.subscribe((state, prevState) => {
    if (state.isEnabled !== prevState.isEnabled) {
      syncHostVisibility(state.isEnabled)
    }
    if (state.theme !== prevState.theme) {
      syncShadowTheme()
    }
  })

  root = createRoot(appContainer)
  root.render(<App shadowRoot={shadow} />)

  useToolbarStore.getState().setEnabled(false)
  syncHostVisibility(false)
}

function bootstrap() {
  const win = window as unknown as Record<string, unknown>
  if (win[CONTENT_INSTALLED_KEY]) return
  win[CONTENT_INSTALLED_KEY] = true

  /**
   * 仅处理顶层挂载开关与状态查询；其他消息不调用 sendResponse，交由 App.tsx 监听器处理
   */
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    switch (message.type) {
      case 'ENABLE_EXTENSION':
        useToolbarStore.getState().setEnabled(true)
        syncHostVisibility(true)
        sendResponse({ success: true })
        return false
      case 'DISABLE_EXTENSION':
        useToolbarStore.getState().setEnabled(false)
        syncHostVisibility(false)
        sendResponse({ success: true })
        return false
      case 'GET_STATUS':
        sendResponse({
          success: true,
          enabled: useToolbarStore.getState().isEnabled,
        })
        return false
      default:
        // 返回 false 且不响应，让 App.tsx 的 listener 正常接管
        return false
    }
  })

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true })
  } else {
    init()
  }
}

bootstrap()

function getStyles(isDark: boolean): string {
  const colors = isDark
    ? {
        background: '240 6% 10%',
        foreground: '0 0% 98%',
        muted: '240 3.7% 15.9%',
        mutedForeground: '240 5% 64.9%',
        border: '240 3.7% 20%',
        primary: '0 0% 98%',
        primaryForeground: '240 5.9% 10%',
      }
    : {
        background: '0 0% 100%',
        foreground: '240 10% 3.9%',
        muted: '240 4.8% 95.9%',
        mutedForeground: '240 3.8% 46.1%',
        border: '240 5.9% 90%',
        primary: '240 5.9% 10%',
        primaryForeground: '0 0% 98%',
      }

  return `
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    :host {
      --background: ${colors.background};
      --foreground: ${colors.foreground};
      --muted: ${colors.muted};
      --muted-foreground: ${colors.mutedForeground};
      --border: ${colors.border};
      --primary: ${colors.primary};
      --primary-foreground: ${colors.primaryForeground};
      --highlight-red: 0 84% 60%;
      --highlight-blue: 217 91% 60%;
      --highlight-yellow: 48 96% 53%;
      --highlight-cyan: 187 85% 53%;
      --highlight-green: 142 71% 45%;
      --highlight-purple: 262 83% 58%;
    }

    .gripper-container {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Segoe UI", Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.45;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      pointer-events: auto;
    }

    @keyframes gripper-shutter {
      0% { opacity: 0.7; }
      100% { opacity: 0; }
    }
  `
}
