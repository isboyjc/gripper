import { useState, useMemo } from 'react'
import {
  Copy,
  Check,
  Code2,
  Layers,
  Sparkles,
  Box,
  SwatchBook,
  Accessibility,
  Eye,
  EyeOff,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { buildAIContextPrompt, estimateTokenCount } from '@/lib/aiContext'
import { PromptPreviewBody } from '@/components/PromptPreviewBody'
import type { AIPromptMode, SelectedElementInfo } from '@/types'
import type { I18nMessages, Locale } from '@/i18n'

export type SidePanelView = 'element' | 'design-system' | 'a11y'

interface PanelHeaderProps {
  activeView: SidePanelView
  onViewChange: (view: SidePanelView) => void
  elementInfo: SelectedElementInfo | null
  liveEdits?: Record<string, string>
  locale?: Locale
  theme?: 'light' | 'dark'
  t?: I18nMessages['sidepanel']
  tQuick?: I18nMessages['quickCard']
}

/**
 * 侧边栏头部（含 Element / Design System 顶部分段切换、框架组件识别、3 Tab + 复制 Prompt 与内联实时预览）
 */
export function PanelHeader({
  activeView,
  onViewChange,
  elementInfo,
  liveEdits,
  locale = 'en',
  theme = 'dark',
  t,
  tQuick,
}: PanelHeaderProps) {
  const { copied, copy } = useCopyToClipboard()
  const { copied: aiCopied, copy: copyAi } = useCopyToClipboard()
  const { copied: fwCopied, copy: copyFw } = useCopyToClipboard()
  const [aiMode, setAiMode] = useState<AIPromptMode>('replicate')
  const [showPreview, setShowPreview] = useState(false)
  const [hoveredMode, setHoveredMode] = useState<AIPromptMode | null>(null)

  const width = elementInfo?.dimensions?.width ?? elementInfo?.boxModel.content.width ?? 0
  const height = elementInfo?.dimensions?.height ?? elementInfo?.boxModel.content.height ?? 0
  const fw = elementInfo?.frameworkInfo
  const fwLocation = fw?.sourceFile
    ? `${fw.sourceFile.split('/').slice(-2).join('/')}${fw.sourceLine ? `:${fw.sourceLine}` : ''}`
    : null

  const aiModes: Array<{
    id: AIPromptMode
    short: string
    title: string
    desc: string
  }> = [
    {
      id: 'replicate',
      short: tQuick?.aiModeReplicate || 'Rebuild',
      title: tQuick?.aiModeReplicateTitle || 'Rebuild UI',
      desc: tQuick?.aiModeReplicateDesc || 'HTML + CSS + Tailwind for 1:1 component clone',
    },
    {
      id: 'fix',
      short: tQuick?.aiModeFix || 'Fix',
      title: tQuick?.aiModeFixTitle || 'Debug & Fix',
      desc: tQuick?.aiModeFixDesc || 'Source file path + Live Edit diff for local fixes',
    },
    {
      id: 'spec',
      short: tQuick?.aiModeSpec || 'Spec',
      title: tQuick?.aiModeSpecTitle || 'Design Spec',
      desc: tQuick?.aiModeSpecDesc || 'Tokens, spacing & WCAG contrast only (no HTML)',
    },
  ]

  const effectivePreviewMode = hoveredMode ?? aiMode
  const previewModeMeta = aiModes.find((m) => m.id === effectivePreviewMode) ?? aiModes[0]
  const editCount = liveEdits
    ? Object.values(liveEdits).filter((v) => v.trim() !== '').length
    : 0

  const previewPrompt = useMemo(() => {
    if (!elementInfo || !showPreview) return ''
    return buildAIContextPrompt(elementInfo, effectivePreviewMode, liveEdits, locale)
  }, [elementInfo, showPreview, effectivePreviewMode, liveEdits, locale])

  const previewTokens = useMemo(
    () => (previewPrompt ? estimateTokenCount(previewPrompt) : 0),
    [previewPrompt]
  )

  const handleCopyAi = () => {
    if (!elementInfo) return
    const prompt = buildAIContextPrompt(elementInfo, aiMode, liveEdits, locale)
    void copyAi(prompt)
  }

  return (
    <div className="px-3.5 py-3 border-b border-border bg-background sticky top-0 z-40 space-y-2.5">
      {/* 品牌行 + 对比度胶囊 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            className="text-foreground shrink-0"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M.975 7q0-2.5 1.763-4.262T7 .974V3Q5.35 3 4.175 4.175T3 7zM5.3 18.725Q3.025 16.45 3.025 13.25T5.3 7.775L7.05 6l.3.3q.725.725.725 1.762T7.35 9.826l-.35.35q-.3.3-.3.713t.3.712l.9.9q.65.65.65 1.575T7.9 15.65l1.075 1.075q1.1-1.1 1.1-2.637T8.95 11.425l-.55-.55q.65-.65.925-1.463T9.55 7.75l4.475-4.475q.3-.3.713-.3t.712.3t.3.712t-.3.713l-4.675 4.675l1.05 1.05l6.025-6q.3-.3.7-.3t.7.3t.3.7t-.3.7l-6 6.025l1.05 1.05l5.3-5.3q.3-.3.713-.3t.712.3t.3.713t-.3.712l-5.3 5.3l1.05 1.05l4.05-4.05q.3-.3.713-.3t.712.3t.3.713t-.3.712l-6 5.975Q13.975 21 10.775 21T5.3 18.725m11.7 4.3V21q1.65 0 2.825-1.175T21 17h2.025q0 2.5-1.763 4.263T17 23.025"
            />
          </svg>
          <h1 className="font-semibold text-sm truncate">Gripper</h1>
        </div>

        {activeView === 'element' && elementInfo?.contrast && (
          <span
            className={cn(
              'px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold whitespace-nowrap shrink-0',
              elementInfo.contrast.level === 'AAA' && 'bg-emerald-500/15 text-emerald-500',
              elementInfo.contrast.level === 'AA' && 'bg-sky-500/15 text-sky-500',
              elementInfo.contrast.level === 'AA Large' && 'bg-amber-500/15 text-amber-500',
              elementInfo.contrast.level === 'Fail' && 'bg-red-500/15 text-red-500'
            )}
            title={`${t?.contrastRatio || 'WCAG Contrast'}: ${elementInfo.contrast.ratio}:1`}
          >
            {elementInfo.contrast.ratio}:1 {elementInfo.contrast.level}
          </span>
        )}
      </div>

      {/* 顶部三等宽分段视图切换：元素 / 规范 / 无障碍 */}
      <div
        role="tablist"
        className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-muted border border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'element'}
          onClick={() => onViewChange('element')}
          className={cn(
            'flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all cursor-pointer',
            activeView === 'element'
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <Box size={12} className="shrink-0" />
          <span className="truncate">{t?.tabElement || 'Element'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'design-system'}
          onClick={() => onViewChange('design-system')}
          className={cn(
            'flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all cursor-pointer',
            activeView === 'design-system'
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <SwatchBook size={12} className="shrink-0" />
          <span className="truncate">{t?.tabDesignSystem || 'Design'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'a11y'}
          onClick={() => onViewChange('a11y')}
          className={cn(
            'flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all cursor-pointer',
            activeView === 'a11y'
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <Accessibility size={12} className="shrink-0" />
          <span className="truncate">{t?.tabA11y || 'A11y'}</span>
        </button>
      </div>

      {/* 当前元素详情头 + 单行 3 Tab + 复制 Prompt + 预览开关 */}
      {activeView === 'element' &&
        (elementInfo ? (
          <div className="space-y-2 pt-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="text-xs font-semibold text-foreground font-mono truncate flex-1"
                title={elementInfo.selector}
              >
                {elementInfo.selector}
              </span>
              <button
                type="button"
                onClick={() => void copy(elementInfo.selector)}
                className="p-1 rounded cursor-pointer text-muted-foreground hover:bg-accent hover:text-foreground transition-colors shrink-0"
                aria-label={t?.copySelector || 'Copy Selector'}
                title={copied ? t?.copied || 'Copied' : t?.copySelector || 'Copy Selector'}
              >
                {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono text-muted-foreground whitespace-nowrap">
                {width} × {height} px
              </span>

              {elementInfo.inShadowDom && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono bg-teal-500/15 text-teal-600 dark:text-teal-400 whitespace-nowrap">
                  <Layers size={10} />
                  #shadow
                </span>
              )}

              {fw && (
                <button
                  type="button"
                  onClick={() =>
                    void copyFw(
                      fw.sourceFile
                        ? `${fw.sourceFile}${fw.sourceLine ? `:${fw.sourceLine}` : ''}`
                        : `<${fw.componentName} />`
                    )
                  }
                  title={fw.sourceFile || fw.componentStack.join(' < ')}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 transition-colors cursor-pointer max-w-full"
                >
                  <Code2 size={10} className="shrink-0" />
                  <span className="truncate">
                    &lt;{fw.componentName} /&gt;{fwLocation ? ` · ${fwLocation}` : ''}
                  </span>
                  {fwCopied && <Check size={10} className="shrink-0" />}
                </button>
              )}
            </div>

            {/* 单行 3 Tab + 复制 Prompt + 预览开关 */}
            <div className="space-y-2">
              <div
                onMouseLeave={() => setHoveredMode(null)}
                className="flex items-center gap-1.5"
              >
                <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-muted border border-border shrink-0">
                  {aiModes.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      title={`${item.title} — ${item.desc}`}
                      onMouseEnter={() => setHoveredMode(item.id)}
                      onClick={() => setAiMode(item.id)}
                      className={cn(
                        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] font-medium whitespace-nowrap cursor-pointer transition-colors',
                        aiMode === item.id
                          ? 'bg-background text-foreground shadow-xs font-semibold'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <span>{item.short}</span>
                      {item.id === 'fix' && editCount > 0 && (
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                        />
                      )}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onMouseEnter={() => setHoveredMode(null)}
                  onClick={handleCopyAi}
                  className={cn(
                    'flex-1 min-w-0 h-7 inline-flex items-center justify-center gap-1 px-2 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90',
                    aiCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-primary text-primary-foreground'
                  )}
                  title={`${t?.copyForAi || 'Copy Prompt'} (Shift+A)`}
                >
                  {aiCopied ? (
                    <Check size={12} className="shrink-0" />
                  ) : (
                    <Sparkles size={12} className="shrink-0" />
                  )}
                  <span className="truncate">
                    {aiCopied ? t?.aiCopied || 'Copied' : t?.copyForAi || 'Copy Prompt'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPreview((prev) => !prev)}
                  aria-label={tQuick?.aiTogglePreview || 'Preview prompt'}
                  aria-pressed={showPreview}
                  title={tQuick?.aiTogglePreview || 'Preview prompt'}
                  className={cn(
                    'w-7 h-7 inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer shrink-0',
                    showPreview
                      ? 'bg-accent text-foreground border-foreground/25'
                      : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                  )}
                >
                  {showPreview ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>

              {/* 侧边栏内联实时 Prompt 预览区（划过 3 个 Tab 实时联动切换） */}
              {showPreview && previewPrompt && (
                <div className="rounded-lg border border-border bg-muted/60 overflow-hidden">
                  <div className="px-2.5 py-1.5 border-b border-border space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-semibold text-foreground truncate">
                        {tQuick?.aiPreviewHeader || 'Prompt Preview'} · {previewModeMeta.title}
                      </span>
                      <span className="font-mono text-muted-foreground shrink-0">
                        ~{previewTokens} tokens
                      </span>
                    </div>
                    <div className="text-[10px] text-muted-foreground leading-snug">
                      {previewModeMeta.desc}
                    </div>
                  </div>
                  <PromptPreviewBody prompt={previewPrompt} theme={theme} maxHeight={180} />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-xs text-muted-foreground">
            {t?.noElementSelected || 'No element selected'}
          </div>
        ))}
    </div>
  )
}
