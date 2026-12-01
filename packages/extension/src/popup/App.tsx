import { useEffect, useState } from 'react'
import {
  Power,
  Moon,
  Sun,
  Monitor,
  ExternalLink,
  Globe,
  Camera,
  ChevronDown,
  PanelRight,
  Sparkles,
  Keyboard,
} from 'lucide-react'
import type { Locale } from '@/i18n'
import { getMessages, detectLocale } from '@/i18n'
import { useScreenshotStore } from '@/stores/screenshotStore'
import { getExtensionVersion, cn } from '@/lib/utils'
import type { ThemeMode } from '@/types'

interface ExtensionState {
  enabled: boolean
  theme: ThemeMode
  locale: Locale
  showQuickCard: boolean
  currentTabId: number | null
}

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function ThemeModeIcon({ theme }: { theme: ThemeMode }) {
  if (theme === 'system') return <Monitor size={15} className="text-muted-foreground shrink-0" />
  if (theme === 'dark') return <Moon size={15} className="text-muted-foreground shrink-0" />
  return <Sun size={15} className="text-muted-foreground shrink-0" />
}

export function App() {
  const [state, setState] = useState<ExtensionState>({
    enabled: false,
    theme: 'system',
    locale: detectLocale(),
    showQuickCard: true,
    currentTabId: null,
  })
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme)
  const [isScreenshotSettingsExpanded, setIsScreenshotSettingsExpanded] = useState(false)
  const [restrictedNotice, setRestrictedNotice] = useState(false)

  const screenshotSettings = useScreenshotStore()
  const t = getMessages(state.locale)

  useEffect(() => {
    let active = true

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id
      if (!tabId) return
      chrome.runtime.sendMessage({ type: 'GET_STATE', tabId }, (response) => {
        if (!active || !response?.success) return
        setState((prev) => ({
          ...prev,
          enabled: response.data.enabled ?? false,
          theme: (response.data.theme as ThemeMode) || 'system',
          locale: (response.data.locale as Locale) || detectLocale(),
          showQuickCard: response.data.showQuickCard ?? true,
          currentTabId: tabId,
        }))
      })
    })

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light')
    mq.addEventListener('change', onChange)
    return () => {
      active = false
      mq.removeEventListener('change', onChange)
    }
  }, [])

  const resolvedTheme = state.theme === 'system' ? systemTheme : state.theme

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark')
    document.documentElement.classList.add(resolvedTheme)
    document.documentElement.lang = state.locale === 'zh' ? 'zh-CN' : 'en'
  }, [resolvedTheme, state.locale])

  const toggleExtension = async () => {
    if (!state.currentTabId) return
    const nextEnabled = !state.enabled
    setRestrictedNotice(false)
    setState((prev) => ({ ...prev, enabled: nextEnabled }))

    try {
      const res = (await chrome.runtime.sendMessage({
        type: 'TOGGLE_EXTENSION',
        tabId: state.currentTabId,
        payload: nextEnabled,
      })) as { success?: boolean; restricted?: boolean } | undefined

      if (nextEnabled && res && !res.success) {
        setState((prev) => ({ ...prev, enabled: false }))
        if (res.restricted) setRestrictedNotice(true)
        return
      }

      if (!nextEnabled) {
        chrome.runtime.sendMessage({ type: 'CLOSE_SIDE_PANEL', tabId: state.currentTabId }).catch(() => {})
      }
    } catch (error) {
      console.error('[Gripper Popup] Failed to toggle extension:', error)
      setState((prev) => ({ ...prev, enabled: !nextEnabled }))
    }
  }

  const openSidePanel = async () => {
    if (!state.currentTabId) return
    setRestrictedNotice(false)
    // 立即携带 enableIfNeeded 触发打开侧边栏，确保在用户手势内完成 chrome.sidePanel.open
    await chrome.runtime
      .sendMessage({
        type: 'OPEN_SIDE_PANEL',
        tabId: state.currentTabId,
        enableIfNeeded: !state.enabled,
      })
      .catch(() => {})
    window.close()
  }

  const toggleTheme = async () => {
    const themes: ThemeMode[] = ['system', 'light', 'dark']
    const nextTheme = themes[(themes.indexOf(state.theme) + 1) % themes.length]
    setState((prev) => ({ ...prev, theme: nextTheme }))
    chrome.runtime.sendMessage({ type: 'THEME_CHANGE', payload: nextTheme }).catch(() => {})
  }

  const toggleLocale = () => {
    const nextLocale: Locale = state.locale === 'en' ? 'zh' : 'en'
    setState((prev) => ({ ...prev, locale: nextLocale }))
    chrome.runtime.sendMessage({ type: 'LOCALE_CHANGE', payload: nextLocale }).catch(() => {})
  }

  const toggleQuickCard = () => {
    const next = !state.showQuickCard
    setState((prev) => ({ ...prev, showQuickCard: next }))
    chrome.runtime.sendMessage({ type: 'QUICK_CARD_CHANGE', payload: next }).catch(() => {})
  }

  const themeLabel =
    state.theme === 'system'
      ? t.popup.themeSystem
      : state.theme === 'light'
        ? t.popup.themeLight
        : t.popup.themeDark

  return (
    <div className="w-[280px] bg-background text-foreground select-none">
      {/* 头部品牌 + 电源开关 */}
      <div className="px-4 py-3.5 border-b border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg border border-border bg-muted flex items-center justify-center shrink-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              className="text-foreground"
              aria-hidden="true"
            >
              <path
                fill="currentColor"
                d="M.975 7q0-2.5 1.763-4.262T7 .974V3Q5.35 3 4.175 4.175T3 7zM5.3 18.725Q3.025 16.45 3.025 13.25T5.3 7.775L7.05 6l.3.3q.725.725.725 1.762T7.35 9.826l-.35.35q-.3.3-.3.713t.3.712l.9.9q.65.65.65 1.575T7.9 15.65l1.075 1.075q1.1-1.1 1.1-2.637T8.95 11.425l-.55-.55q.65-.65.925-1.463T9.55 7.75l4.475-4.475q.3-.3.713-.3t.712.3t.3.712t-.3.713l-4.675 4.675l1.05 1.05l6.025-6q.3-.3.7-.3t.7.3t.3.7t-.3.7l-6 6.025l1.05 1.05l5.3-5.3q.3-.3.713-.3t.712.3t.3.713t-.3.712l-5.3 5.3l1.05 1.05l4.05-4.05q.3-.3.713-.3t.712.3t.3.713t-.3.712l-6 5.975Q13.975 21 10.775 21T5.3 18.725m11.7 4.3V21q1.65 0 2.825-1.175T21 17h2.025q0 2.5-1.763 4.263T17 23.025"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold leading-tight truncate">{t.popup.title}</h1>
            <p className="text-[11px] text-muted-foreground truncate">{t.popup.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void toggleExtension()}
          aria-label={state.enabled ? t.popup.disabled : t.popup.enabled}
          title={state.enabled ? t.popup.disabled : t.popup.enabled}
          className={cn(
            'p-2.5 rounded-xl border transition-all cursor-pointer shrink-0',
            state.enabled
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/25'
              : 'bg-muted border-border text-muted-foreground hover:text-foreground'
          )}
        >
          <Power size={18} />
        </button>
      </div>

      {/* 当前状态 + 快捷入口 */}
      <div className="px-4 py-2.5 border-b border-border space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">{t.popup.status}</span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 font-medium',
              state.enabled ? 'text-emerald-500' : 'text-muted-foreground'
            )}
          >
            <span
              className={cn(
                'w-1.5 h-1.5 rounded-full',
                state.enabled ? 'bg-emerald-500' : 'bg-muted-foreground/50'
              )}
            />
            {state.enabled ? t.popup.enabled : t.popup.disabled}
          </span>
        </div>

        <button
          type="button"
          onClick={() => void openSidePanel()}
          className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
        >
          <PanelRight size={14} />
          <span>{t.popup.openSidePanel}</span>
        </button>

        {restrictedNotice && (
          <div className="px-2.5 py-1.5 rounded-md bg-amber-500/12 border border-amber-500/30 text-[11px] text-amber-600 dark:text-amber-400 leading-snug">
            {t.popup.restrictedPage}
          </div>
        )}
      </div>

      {/* 偏好设置列表 */}
      <div className="p-1.5 space-y-0.5">
        {/* 悬浮速查卡开关 */}
        <button
          type="button"
          onClick={toggleQuickCard}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs hover:bg-accent transition-colors cursor-pointer text-left"
        >
          <Sparkles size={15} className="text-muted-foreground shrink-0" />
          <span className="flex-1 text-foreground">{t.popup.quickCard}</span>
          <span
            className={cn(
              'w-7 h-4 rounded-full p-0.5 transition-colors flex items-center',
              state.showQuickCard ? 'bg-emerald-500 justify-end' : 'bg-muted-foreground/30 justify-start'
            )}
          >
            <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
          </span>
        </button>

        {/* 主题 */}
        <button
          type="button"
          onClick={() => void toggleTheme()}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs hover:bg-accent transition-colors cursor-pointer text-left"
        >
          <ThemeModeIcon theme={state.theme} />
          <span className="flex-1 text-foreground">{t.popup.theme}</span>
          <span className="text-[11px] text-muted-foreground">{themeLabel}</span>
        </button>

        {/* 语言 */}
        <button
          type="button"
          onClick={toggleLocale}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs hover:bg-accent transition-colors cursor-pointer text-left"
        >
          <Globe size={15} className="text-muted-foreground shrink-0" />
          <span className="flex-1 text-foreground">{t.popup.language}</span>
          <span className="text-[11px] text-muted-foreground">
            {state.locale === 'en' ? 'English' : '中文'}
          </span>
        </button>

        {/* 截图设置折叠区 */}
        <div>
          <button
            type="button"
            onClick={() => setIsScreenshotSettingsExpanded((prev) => !prev)}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs hover:bg-accent transition-colors cursor-pointer text-left"
          >
            <Camera size={15} className="text-muted-foreground shrink-0" />
            <span className="flex-1 text-foreground">{t.popup.screenshotSettings}</span>
            <ChevronDown
              size={14}
              className={cn(
                'text-muted-foreground transition-transform duration-150',
                isScreenshotSettingsExpanded && 'rotate-180'
              )}
            />
          </button>

          {isScreenshotSettingsExpanded && (
            <div className="pl-8 pr-3 py-1.5 space-y-2 text-xs text-muted-foreground">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={screenshotSettings.showWatermark}
                  onChange={(e) => screenshotSettings.setShowWatermark(e.target.checked)}
                  className="cursor-pointer accent-primary"
                />
                <span>{t.popup.showWatermark}</span>
              </label>

              <label
                className={cn(
                  'flex items-center gap-2',
                  screenshotSettings.showWatermark ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                )}
              >
                <input
                  type="checkbox"
                  checked={screenshotSettings.includeTimestamp}
                  onChange={(e) => screenshotSettings.setIncludeTimestamp(e.target.checked)}
                  disabled={!screenshotSettings.showWatermark}
                  className="accent-primary"
                />
                <span>{t.popup.includeTimestamp}</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={screenshotSettings.expandCaptureArea}
                  onChange={(e) => screenshotSettings.setExpandCaptureArea(e.target.checked)}
                  className="cursor-pointer accent-primary"
                />
                <span>{t.popup.expandCaptureArea}</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={screenshotSettings.showGridOverlay}
                  onChange={(e) => screenshotSettings.setShowGridOverlay(e.target.checked)}
                  className="cursor-pointer accent-primary"
                />
                <span>{t.popup.showGridOverlay}</span>
              </label>
            </div>
          )}
        </div>

        {/* 官网链接 */}
        <button
          type="button"
          onClick={() => chrome.tabs.create({ url: 'https://gripper.isboyjc.com' })}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs hover:bg-accent transition-colors cursor-pointer text-left"
        >
          <ExternalLink size={15} className="text-muted-foreground shrink-0" />
          <span className="flex-1 text-foreground">{t.popup.learnMore}</span>
        </button>
      </div>

      {/* 底部快捷键提示 + 版本 */}
      <div className="px-4 py-2 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1 font-mono">
          <Keyboard size={12} />
          Alt+Shift+G
        </span>
        <span className="font-mono">{getExtensionVersion()}</span>
      </div>
    </div>
  )
}
