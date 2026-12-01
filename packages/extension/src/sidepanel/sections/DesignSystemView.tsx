import { useState } from 'react'
import {
  RefreshCw,
  Copy,
  Check,
  Download,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  MapPin,
  SwatchBook,
} from 'lucide-react'
import { CollapsibleSection, ColorSwatch } from '../components'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { copyTextToClipboard } from '@/lib/clipboard'
import { exportDesignTokens } from '@/lib/designSystem'
import { formatColorValue } from '@/lib/color'
import { cn } from '@/lib/utils'
import type {
  ColorFormat,
  DesignSystemReport,
  DesignTokenColor,
  DesignTokenExportFormat,
} from '@/types'
import type { I18nMessages, Locale } from '@/i18n'

interface DesignSystemViewProps {
  report: DesignSystemReport | null
  isScanning: boolean
  locale?: Locale
  colorFormat: ColorFormat
  onColorFormatChange: (format: ColorFormat) => void
  onRescan: () => void
  onLocateSelector: (selector: string) => void
  t: I18nMessages['designSystem']
  tSidepanel: I18nMessages['sidepanel']
}

const EXPORT_EXTENSIONS: Record<DesignTokenExportFormat, string> = {
  'tailwind-v4': 'gripper-theme.css',
  'css-vars': 'gripper-vars.css',
  'w3c-json': 'design-tokens.json',
  'ai-markdown': 'DESIGN.md',
}

function TokenSwatchButton({
  color,
  format,
}: {
  color: DesignTokenColor
  format: ColorFormat
}) {
  const { copied, copy } = useCopyToClipboard()
  const value = formatColorValue(color, format)

  return (
    <button
      type="button"
      onClick={() => void copy(value)}
      title={`${value} (${color.count}×)`}
      className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted border border-border/60 hover:border-border transition-colors cursor-pointer max-w-full"
    >
      <ColorSwatch color={color.hex} size={14} />
      <span className="text-[11px] font-mono text-foreground truncate">
        {copied ? <Check size={11} className="text-success inline" /> : value}
      </span>
      <span className="text-[9.5px] font-mono text-muted-foreground shrink-0">
        {color.count}×
      </span>
    </button>
  )
}

/**
 * 整站 Design System Token 提取 + Design Lint 一致性体检 + 多格式导出视图
 */
export function DesignSystemView({
  report,
  isScanning,
  locale = 'en',
  colorFormat,
  onColorFormatChange,
  onRescan,
  onLocateSelector,
  t,
  tSidepanel,
}: DesignSystemViewProps) {
  const [exportFormat, setExportFormat] = useState<DesignTokenExportFormat>('tailwind-v4')
  const [expanded, setExpanded] = useState<string[]>([
    'export',
    'lint',
    'colors',
    'typography',
    'radii',
    'spacing',
  ])
  const { copied: tokenCopied, copy: copyTokens } = useCopyToClipboard()
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const copyTokenItem = (key: string, text: string) => {
    void copyTextToClipboard(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400)
  }

  const toggle = (id: string) => {
    setExpanded((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  // 空状态
  if (!report) {
    return (
      <div className="p-6 text-center flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-12 h-12 rounded-2xl bg-muted border border-border flex items-center justify-center text-foreground mb-3">
          <SwatchBook size={22} />
        </div>
        <h2 className="text-sm font-semibold text-foreground">{t.emptyTitle}</h2>
        <p className="text-xs text-muted-foreground mt-1.5 max-w-[240px] leading-relaxed">
          {t.emptyDesc}
        </p>
        <button
          type="button"
          onClick={onRescan}
          disabled={isScanning}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={13} className={cn(isScanning && 'animate-spin')} />
          <span>{isScanning ? t.scanning : t.scanNow}</span>
        </button>
      </div>
    )
  }

  const exportedCode = exportDesignTokens(report, exportFormat, locale)

  const handleDownloadTokens = () => {
    const blob = new Blob([exportedCode], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = EXPORT_EXTENSIONS[exportFormat]
    a.click()
    URL.revokeObjectURL(url)
  }

  const scoreColor =
    report.score >= 85
      ? 'text-emerald-500 bg-emerald-500/15 border-emerald-500/30'
      : report.score >= 65
        ? 'text-amber-500 bg-amber-500/15 border-amber-500/30'
        : 'text-red-500 bg-red-500/15 border-red-500/30'

  const roles: Array<{ key: DesignTokenColor['role']; label: string }> = [
    { key: 'brand', label: t.colorRoles.brand },
    { key: 'surface', label: t.colorRoles.surface },
    { key: 'text', label: t.colorRoles.text },
    { key: 'border', label: t.colorRoles.border },
  ]

  const exportTabs: Array<{ id: DesignTokenExportFormat; label: string }> = [
    { id: 'tailwind-v4', label: t.exportTailwind },
    { id: 'css-vars', label: t.exportCssVars },
    { id: 'w3c-json', label: t.exportJson },
    { id: 'ai-markdown', label: t.exportAiMd },
  ]

  const maxSpacingCount = Math.max(1, ...report.spacings.map((s) => s.count))

  const lintKindLabel = (kind: DesignSystemReport['lintIssues'][number]['kind']) => {
    switch (kind) {
      case 'contrast':
        return t.lintKinds.contrast
      case 'near-color':
        return t.lintKinds.nearColor
      case 'outlier-radius':
        return t.lintKinds.outlierRadius
      case 'font-count':
        return t.lintKinds.fontCount
    }
  }

  return (
    <div className="pb-4">
      {/* 顶部健康度评分概览栏 */}
      <div className="px-3.5 py-3 border-b border-border bg-muted/35 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={cn(
              'w-10 h-10 rounded-xl border flex flex-col items-center justify-center font-mono font-bold text-sm shrink-0',
              scoreColor
            )}
          >
            {report.score}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-foreground truncate">{t.score}</div>
            <div className="text-[11px] font-mono text-muted-foreground truncate">
              {report.scannedElements} {t.nodesScanned} · {t.gridSystem} {report.gridBase}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onRescan}
          disabled={isScanning}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs font-medium text-foreground hover:bg-accent transition-colors cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-50"
        >
          <RefreshCw size={12} className={cn(isScanning && 'animate-spin')} />
          <span>{isScanning ? t.scanning : t.rescan}</span>
        </button>
      </div>

      {/* 1. 一键导出 Design Tokens */}
      <CollapsibleSection
        title={t.exportTitle}
        expanded={expanded.includes('export')}
        onToggle={() => toggle('export')}
        action={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void copyTokens(exportedCode)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted border border-border text-[11px] text-foreground hover:bg-accent cursor-pointer whitespace-nowrap"
            >
              {tokenCopied ? <Check size={11} className="text-success" /> : <Copy size={11} />}
              <span>{tokenCopied ? tSidepanel.copied : tSidepanel.copy}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTokens}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary text-primary-foreground text-[11px] font-medium hover:opacity-90 cursor-pointer whitespace-nowrap"
              title={t.downloadFile}
            >
              <Download size={11} />
              <span>{t.downloadFile}</span>
            </button>
          </div>
        }
      >
        <div className="p-3 space-y-2.5">
          {/* 2x2 等宽格式选择器（中英文下均整齐对齐） */}
          <div className="grid grid-cols-2 gap-1.5">
            {exportTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setExportFormat(tab.id)}
                className={cn(
                  'py-1.5 px-2 rounded-md text-[11px] font-mono font-medium border transition-colors cursor-pointer whitespace-nowrap truncate',
                  exportFormat === tab.id
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <pre className="max-h-[160px] overflow-auto custom-scrollbar rounded-lg border border-border bg-muted p-2.5 font-mono text-[10.5px] leading-relaxed text-foreground">
            <code>{exportedCode}</code>
          </pre>
        </div>
      </CollapsibleSection>

      {/* 2. Design Lint 设计一致性体检 */}
      <CollapsibleSection
        title={`${t.lintSection} (${report.lintIssues.length})`}
        expanded={expanded.includes('lint')}
        onToggle={() => toggle('lint')}
      >
        <div className="p-3 space-y-2">
          {report.lintIssues.length === 0 ? (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{t.lintClean}</span>
            </div>
          ) : (
            report.lintIssues.map((issue) => (
              <div
                key={issue.id}
                className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-muted/80 border border-border/70"
              >
                <div className="flex items-start gap-2 min-w-0">
                  {issue.severity === 'error' ? (
                    <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
                  ) : issue.severity === 'warning' ? (
                    <AlertTriangle size={14} className="text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <Info size={14} className="text-sky-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-foreground">
                      {lintKindLabel(issue.kind)}
                    </div>
                    <div className="text-[11px] font-mono text-muted-foreground break-all mt-0.5">
                      <span className="text-foreground font-semibold">{issue.value}</span>
                      {' · '}
                      {issue.detail}
                    </div>
                  </div>
                </div>

                {issue.selector && (
                  <button
                    type="button"
                    onClick={() => onLocateSelector(issue.selector!)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-background border border-border text-[10.5px] text-muted-foreground hover:text-foreground hover:border-foreground/30 cursor-pointer shrink-0 whitespace-nowrap"
                    title={issue.selector}
                  >
                    <MapPin size={11} />
                    <span>{t.locate}</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </CollapsibleSection>

      {/* 3. 全站语义色板 */}
      <CollapsibleSection
        title={`${t.colorsSection} (${report.colors.length})`}
        expanded={expanded.includes('colors')}
        onToggle={() => toggle('colors')}
        action={
          <select
            value={colorFormat}
            onChange={(e) => onColorFormatChange(e.target.value as ColorFormat)}
            aria-label="Color format"
            className="text-xs px-2 py-0.5 rounded bg-muted border border-border text-foreground cursor-pointer focus:outline-none"
          >
            <option value="HEX/HEXA">HEX</option>
            <option value="RGB/RGBA">RGB</option>
            <option value="HSL/HSLA">HSL</option>
            <option value="OKLCH">OKLCH</option>
            <option value="Tailwind">Tailwind</option>
          </select>
        }
      >
        <div className="p-3 space-y-3">
          {roles.map(({ key, label }) => {
            const list = report.colors.filter((c) => c.role === key)
            if (list.length === 0) return null
            return (
              <div key={key}>
                <h4 className="text-[11px] text-muted-foreground mb-1.5">{label}</h4>
                <div className="flex flex-wrap gap-1.5">
                  {list.map((color) => (
                    <TokenSwatchButton
                      key={`${key}-${color.hex}`}
                      color={color}
                      format={colorFormat}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </CollapsibleSection>

      {/* 4. 字体与字号阶梯 */}
      {report.typeScale.length > 0 && (
        <CollapsibleSection
          title={`${t.typographySection} (${report.typeScale.length})`}
          expanded={expanded.includes('typography')}
          onToggle={() => toggle('typography')}
        >
          <div className="p-3 space-y-2.5">
            {report.fonts.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {report.fonts.map((f) => (
                  <span
                    key={f.name}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted border border-border text-[11px] font-medium text-foreground"
                  >
                    <span>{f.name}</span>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {f.count}×
                    </span>
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              {report.typeScale.map((ts, idx) => {
                const key = `type-${idx}`
                const isCopied = copiedKey === key
                return (
                  <button
                    key={`${ts.fontFamily}-${ts.fontSize}-${ts.fontWeight}-${idx}`}
                    type="button"
                    onClick={() =>
                      copyTokenItem(
                        key,
                        `font-family: "${ts.fontFamily}", sans-serif;\nfont-size: ${ts.fontSize};\nfont-weight: ${ts.fontWeight};\nline-height: ${ts.lineHeight};`
                      )
                    }
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-muted/70 border border-border/50 hover:border-border text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-info shrink-0">
                        {ts.fontSize}
                      </span>
                      <span className="text-[11px] text-foreground truncate">{ts.fontFamily}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground shrink-0">
                      {isCopied ? (
                        <span className="inline-flex items-center gap-0.5 text-success font-semibold">
                          <Check size={11} />
                          {tSidepanel.copied}
                        </span>
                      ) : (
                        <>
                          <span>w{ts.fontWeight}</span>
                          <span>{ts.count}×</span>
                        </>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </CollapsibleSection>
      )}

      {/* 5. 圆角规范 */}
      {report.radii.length > 0 && (
        <CollapsibleSection
          title={`${t.radiiSection} (${report.radii.length})`}
          expanded={expanded.includes('radii')}
          onToggle={() => toggle('radii')}
        >
          <div className="p-3 flex flex-wrap gap-2">
            {report.radii.map((r) => {
              const key = `radius-${r.value}`
              const isCopied = copiedKey === key
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => copyTokenItem(key, `border-radius: ${r.value};`)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-muted border border-border/60 hover:border-border cursor-pointer transition-colors"
                >
                  <span
                    className="w-5 h-5 border-2 border-info bg-info/15 shrink-0"
                    style={{ borderRadius: r.px >= 9999 ? '9999px' : `${Math.min(r.px, 10)}px` }}
                  />
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {isCopied ? <Check size={12} className="text-success inline" /> : r.value}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">{r.count}×</span>
                </button>
              )
            })}
          </div>
        </CollapsibleSection>
      )}

      {/* 6. 间距阶梯 */}
      {report.spacings.length > 0 && (
        <CollapsibleSection
          title={`${t.spacingSection} (${report.spacings.length})`}
          expanded={expanded.includes('spacing')}
          onToggle={() => toggle('spacing')}
        >
          <div className="p-3 space-y-1.5">
            {report.spacings.map((s) => {
              const key = `spacing-${s.value}`
              const isCopied = copiedKey === key
              return (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => copyTokenItem(key, s.value)}
                  className="w-full flex items-center gap-2 text-xs font-mono py-0.5 rounded hover:bg-muted/70 transition-colors cursor-pointer"
                >
                  <span className="w-10 text-right text-foreground font-semibold shrink-0">
                    {s.value}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-info/70"
                      style={{ width: `${Math.max(8, Math.round((s.count / maxSpacingCount) * 100))}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-[10px] text-muted-foreground shrink-0">
                    {isCopied ? <Check size={11} className="text-success inline" /> : `${s.count}×`}
                  </span>
                </button>
              )
            })}
          </div>
        </CollapsibleSection>
      )}

      {/* 7. 阴影层级 */}
      {report.shadows.length > 0 && (
        <CollapsibleSection
          title={`${t.shadowsSection} (${report.shadows.length})`}
          expanded={expanded.includes('shadows')}
          onToggle={() => toggle('shadows')}
        >
          <div className="p-3 space-y-2">
            {report.shadows.map((sh, idx) => {
              const key = `shadow-${idx}`
              const isCopied = copiedKey === key
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => copyTokenItem(key, `box-shadow: ${sh.value};`)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg bg-muted/60 border border-border/60 hover:border-border text-left cursor-pointer transition-colors"
                >
                  <span
                    className="w-8 h-8 rounded-md bg-background border border-border shrink-0"
                    style={{ boxShadow: sh.value }}
                  />
                  <span className="text-[10.5px] font-mono text-muted-foreground line-clamp-2 flex-1 break-all">
                    {sh.value}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                    {isCopied ? <Check size={12} className="text-success inline" /> : `${sh.count}×`}
                  </span>
                </button>
              )
            })}
          </div>
        </CollapsibleSection>
      )}
    </div>
  )
}
