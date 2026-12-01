import { useEffect, useState, useCallback, useRef } from 'react'
import {
  DocumentTree,
  BoxModel,
  CSSProperties,
  TextContent,
  ColorsList,
  TypographyList,
  AssetsList,
} from './sections'
import { DesignSystemView } from './sections/DesignSystemView'
import { A11yView } from './sections/A11yView'
import { PanelHeader, type SidePanelView } from './PanelHeader'
import { detectLocale, getMessages } from '@/i18n'
import type {
  SelectedElementInfo,
  ColorFormat,
  PickedColorEntry,
  ThemeMode,
  DesignSystemReport,
  A11yReport,
} from '@/types'
import type { Locale, I18nMessages } from '@/i18n'
import { getExtensionVersion } from '@/lib/utils'

const COLOR_HISTORY_KEY = 'gripper_color_history'

function getSystemAppearance(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function App() {
  const [activeView, setActiveView] = useState<SidePanelView>('element')
  const [themeMode, setThemeMode] = useState<ThemeMode>('system')
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemAppearance)
  const [locale, setLocale] = useState<Locale>(detectLocale)
  const [elementInfo, setElementInfo] = useState<SelectedElementInfo | null>(null)
  const [designReport, setDesignReport] = useState<DesignSystemReport | null>(null)
  const [isScanningDesign, setIsScanningDesign] = useState(false)
  const [a11yReport, setA11yReport] = useState<A11yReport | null>(null)
  const [isScanningA11y, setIsScanningA11y] = useState(false)
  const [showA11yPins, setShowA11yPins] = useState(false)
  const [liveEdits, setLiveEdits] = useState<Record<string, string>>({})
  const [pickedHistory, setPickedHistory] = useState<PickedColorEntry[]>([])
  const [isExtensionEnabled, setIsExtensionEnabled] = useState<boolean>(false)
  const [colorFormat, setColorFormat] = useState<ColorFormat>('HEX/HEXA')
  const [expandedSections, setExpandedSections] = useState<string[]>([
    'document',
    'box-model',
    'css',
    'text-content',
    'colors',
    'typography',
    'assets',
  ])
  const currentTabIdRef = useRef<number | null>(null)

  const resolvedTheme = themeMode === 'system' ? systemTheme : themeMode
  const t: I18nMessages = getMessages(locale)

  const sendToActiveTab = useCallback((message: Record<string, unknown>) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, message).catch(() => {})
      }
    })
  }, [])

  const triggerDesignSystemScan = useCallback(() => {
    setIsScanningDesign(true)
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id
      if (!tabId) {
        setIsScanningDesign(false)
        return
      }
      chrome.tabs.sendMessage(tabId, { type: 'SCAN_DESIGN_SYSTEM' }, (res) => {
        setIsScanningDesign(false)
        if (chrome.runtime.lastError) return
        if (res?.success && res.data) {
          setDesignReport(res.data as DesignSystemReport)
        }
      })
    })
  }, [])

  const triggerA11yScan = useCallback(() => {
    setIsScanningA11y(true)
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id
      if (!tabId) {
        setIsScanningA11y(false)
        return
      }
      chrome.tabs.sendMessage(tabId, { type: 'SCAN_A11Y' }, (res) => {
        setIsScanningA11y(false)
        if (chrome.runtime.lastError) return
        if (res?.success && res.data) {
          setA11yReport(res.data as A11yReport)
        }
      })
    })
  }, [])

  const handleToggleA11yPins = useCallback(() => {
    setShowA11yPins((prev) => {
      const next = !prev
      sendToActiveTab({ type: 'TOGGLE_A11Y_PINS', payload: { visible: next } })
      return next
    })
  }, [sendToActiveTab])

  const syncTabState = useCallback((tabId: number) => {
    currentTabIdRef.current = tabId
    setShowA11yPins(false)
    const storageKey = `selectedElementInfo_${tabId}`
    const dsKey = `designSystem_${tabId}`
    const a11yKey = `a11yReport_${tabId}`

    chrome.runtime.sendMessage({ type: 'GET_TAB_STATE', tabId }, (response) => {
      if (chrome.runtime.lastError) return
      const enabled = Boolean(response?.success && response.data?.enabled)
      setIsExtensionEnabled(enabled)
      if (!enabled) {
        setElementInfo(null)
        setDesignReport(null)
        setA11yReport(null)
        setShowA11yPins(false)
        setLiveEdits({})
        return
      }

      chrome.storage.local.get([storageKey, dsKey, a11yKey], (result) => {
        const elementData = result[storageKey]
        if (elementData && typeof elementData === 'object' && 'selector' in elementData) {
          setElementInfo(elementData as SelectedElementInfo)
        } else {
          chrome.tabs.sendMessage(tabId, { type: 'GET_HTML_ELEMENT_INFO' }).catch(() => {})
        }

        const dsData = result[dsKey]
        if (dsData && typeof dsData === 'object' && 'colors' in dsData) {
          setDesignReport(dsData as DesignSystemReport)
        } else {
          setDesignReport(null)
        }

        const a11yData = result[a11yKey]
        if (a11yData && typeof a11yData === 'object' && 'issues' in a11yData) {
          setA11yReport(a11yData as A11yReport)
        } else {
          setA11yReport(null)
        }
      })
    })
  }, [])

  const handleViewChange = useCallback(
    (nextView: SidePanelView) => {
      setActiveView(nextView)
      if (nextView === 'design-system' && isExtensionEnabled && !designReport && !isScanningDesign) {
        triggerDesignSystemScan()
      }
      if (nextView === 'a11y' && isExtensionEnabled && !a11yReport && !isScanningA11y) {
        triggerA11yScan()
      }
    },
    [
      isExtensionEnabled,
      designReport,
      isScanningDesign,
      triggerDesignSystemScan,
      a11yReport,
      isScanningA11y,
      triggerA11yScan,
    ]
  )

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    chrome.storage.local.get(['theme', 'locale', COLOR_HISTORY_KEY], (result) => {
      if (result.theme === 'light' || result.theme === 'dark' || result.theme === 'system') {
        setThemeMode(result.theme)
      }
      if (result.locale === 'en' || result.locale === 'zh') {
        setLocale(result.locale)
      }
      if (Array.isArray(result[COLOR_HISTORY_KEY])) {
        setPickedHistory(result[COLOR_HISTORY_KEY] as PickedColorEntry[])
      }
    })

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) syncTabState(tabs[0].id)
    })

    const handleTabActivated = ({ tabId }: { tabId: number }) => {
      if (tabId !== currentTabIdRef.current) {
        setLiveEdits({})
        syncTabState(tabId)
      }
    }

    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      namespace: string
    ) => {
      if (namespace !== 'local') return

      if (changes.theme) {
        const next = changes.theme.newValue
        if (next === 'light' || next === 'dark' || next === 'system') {
          setThemeMode(next)
        }
      }

      if (changes.locale) {
        const next = changes.locale.newValue
        if (next === 'en' || next === 'zh') setLocale(next)
      }

      if (changes[COLOR_HISTORY_KEY]) {
        const next = changes[COLOR_HISTORY_KEY].newValue
        setPickedHistory(Array.isArray(next) ? (next as PickedColorEntry[]) : [])
      }

      const tabId = currentTabIdRef.current
      if (!tabId) return

      const enabledKey = `tabEnabled_${tabId}`
      if (changes[enabledKey]) {
        const enabled = Boolean(changes[enabledKey].newValue)
        setIsExtensionEnabled(enabled)
        if (!enabled) {
          setElementInfo(null)
          setDesignReport(null)
          setA11yReport(null)
          setShowA11yPins(false)
          setLiveEdits({})
          return
        }
        chrome.tabs.sendMessage(tabId, { type: 'GET_HTML_ELEMENT_INFO' }).catch(() => {})
      }

      const elementKey = `selectedElementInfo_${tabId}`
      if (changes[elementKey]) {
        const newValue = changes[elementKey].newValue
        if (newValue && typeof newValue === 'object' && 'selector' in newValue) {
          setElementInfo((prev) => {
            const nextInfo = newValue as SelectedElementInfo
            if (prev?.selector !== nextInfo.selector) setLiveEdits({})
            return nextInfo
          })
        } else {
          setElementInfo(null)
          setLiveEdits({})
        }
      }

      const dsKey = `designSystem_${tabId}`
      if (changes[dsKey]) {
        const next = changes[dsKey].newValue
        if (next && typeof next === 'object' && 'colors' in next) {
          setDesignReport(next as DesignSystemReport)
        }
      }

      const a11yKey = `a11yReport_${tabId}`
      if (changes[a11yKey]) {
        const next = changes[a11yKey].newValue
        if (next && typeof next === 'object' && 'issues' in next) {
          setA11yReport(next as A11yReport)
        }
      }
    }

    chrome.tabs.onActivated.addListener(handleTabActivated)
    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => {
      chrome.tabs.onActivated.removeListener(handleTabActivated)
      chrome.storage.onChanged.removeListener(handleStorageChange)
    }
  }, [syncTabState])

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark')
    document.documentElement.classList.add(resolvedTheme)
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en'
  }, [resolvedTheme, locale])

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId) ? prev.filter((id) => id !== sectionId) : [...prev, sectionId]
    )
  }

  const handleClearColorHistory = useCallback(() => {
    chrome.runtime.sendMessage({ type: 'CLEAR_COLOR_HISTORY' }).catch(() => {})
  }, [])

  const canSelectParent = !!(elementInfo?.ancestors && elementInfo.ancestors.length > 0)
  const canSelectChild = !!(elementInfo?.children && elementInfo.children.length > 0)

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <PanelHeader
        activeView={activeView}
        onViewChange={handleViewChange}
        elementInfo={isExtensionEnabled ? elementInfo : null}
        liveEdits={liveEdits}
        locale={locale}
        theme={resolvedTheme}
        t={t.sidepanel}
        tQuick={t.quickCard}
      />

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {!isExtensionEnabled ? (
          <div className="flex items-center justify-center h-full p-8 min-h-[300px]">
            <div className="text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-muted border border-border flex items-center justify-center">
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-muted-foreground"
                >
                  <path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z" />
                  <path d="m13 13 6 6" />
                </svg>
              </div>
              <p className="text-foreground text-sm font-medium">{t.sidepanel.extensionNotEnabled}</p>
              <p className="text-muted-foreground text-xs mt-1.5">{t.sidepanel.clickToEnable}</p>
            </div>
          </div>
        ) : activeView === 'design-system' ? (
          <DesignSystemView
            report={designReport}
            isScanning={isScanningDesign}
            locale={locale}
            colorFormat={colorFormat}
            onColorFormatChange={setColorFormat}
            onRescan={triggerDesignSystemScan}
            onLocateSelector={(selector) =>
              sendToActiveTab({ type: 'LOCATE_ELEMENT', selector })
            }
            t={t.designSystem}
            tSidepanel={t.sidepanel}
          />
        ) : activeView === 'a11y' ? (
          <A11yView
            report={a11yReport}
            isScanning={isScanningA11y}
            showPins={showA11yPins}
            locale={locale}
            onRescan={triggerA11yScan}
            onTogglePins={handleToggleA11yPins}
            onLocateSelector={(selector) =>
              sendToActiveTab({ type: 'LOCATE_ELEMENT', selector })
            }
            t={t.a11y}
            tSidepanel={t.sidepanel}
          />
        ) : elementInfo ? (
          <>
            <DocumentTree
              title={t.sidepanel.documentTree}
              tagName={elementInfo.tagName}
              id={elementInfo.id}
              className={elementInfo.className}
              ancestors={elementInfo.ancestors}
              children={elementInfo.children}
              expanded={expandedSections.includes('document')}
              onToggle={() => toggleSection('document')}
              onSelectParent={() => sendToActiveTab({ type: 'SELECT_PARENT' })}
              onSelectChild={() => sendToActiveTab({ type: 'SELECT_CHILD' })}
              onSelectAncestor={(ancestorOffset) =>
                sendToActiveTab({ type: 'SELECT_ANCESTOR', ancestorOffset })
              }
              onSelectChildAt={(childIndex) =>
                sendToActiveTab({ type: 'SELECT_CHILD_AT', childIndex })
              }
              canSelectParent={canSelectParent}
              canSelectChild={canSelectChild}
              t={t.toolbar}
            />
            <BoxModel
              title={t.sidepanel.boxModel}
              info={elementInfo.boxModel}
              expanded={expandedSections.includes('box-model')}
              onToggle={() => toggleSection('box-model')}
              labels={t.boxModel}
            />
            <CSSProperties
              key={elementInfo.selector}
              title={t.sidepanel.cssProperties}
              styles={elementInfo.computedStyles}
              tailwindClasses={elementInfo.tailwindClasses}
              expanded={expandedSections.includes('css')}
              onToggle={() => toggleSection('css')}
              onApplyInlineStyle={(property, value) => {
                setLiveEdits((prev) => ({ ...prev, [property]: value }))
                sendToActiveTab({ type: 'APPLY_INLINE_STYLE', property, value })
              }}
              onResetInlineStyles={() => {
                setLiveEdits({})
                sendToActiveTab({ type: 'RESET_INLINE_STYLES' })
              }}
              t={t.sidepanel}
            />
            <TextContent
              title={t.sidepanel.textContent}
              text={elementInfo.textContent}
              expanded={expandedSections.includes('text-content')}
              onToggle={() => toggleSection('text-content')}
              t={t.sidepanel}
            />
            <ColorsList
              title={t.sidepanel.colors}
              colors={elementInfo.colors}
              contrast={elementInfo.contrast}
              pickedHistory={pickedHistory}
              colorFormat={colorFormat}
              onFormatChange={setColorFormat}
              onClearHistory={handleClearColorHistory}
              expanded={expandedSections.includes('colors')}
              onToggle={() => toggleSection('colors')}
              t={t.sidepanel}
            />
            <TypographyList
              title={t.sidepanel.typography}
              typography={elementInfo.typography}
              expanded={expandedSections.includes('typography')}
              onToggle={() => toggleSection('typography')}
              t={t.sidepanel}
            />
            <AssetsList
              key={`${elementInfo.selector}-${elementInfo.assets?.length ?? 0}`}
              title={t.sidepanel.assets}
              assets={elementInfo.assets}
              expanded={expandedSections.includes('assets')}
              onToggle={() => toggleSection('assets')}
              t={t.sidepanel}
            />
          </>
        ) : (
          <div className="flex items-center justify-center h-full p-8 min-h-[300px]">
            <div className="text-center">
              <p className="text-foreground text-sm font-medium">
                {t.sidepanel.noElementSelected}
              </p>
              <p className="text-muted-foreground text-xs mt-1.5">{t.sidepanel.useInspector}</p>
            </div>
          </div>
        )}
      </div>

      <div className="px-3.5 py-2 border-t border-border text-[11px] text-muted-foreground bg-background">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-mono">{t.sidepanel.shortcuts}</span>
          <span className="font-mono shrink-0">{getExtensionVersion()}</span>
        </div>
      </div>
    </div>
  )
}
