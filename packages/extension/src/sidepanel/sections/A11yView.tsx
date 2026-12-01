import { useState } from 'react'
import {
  Accessibility,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  Info,
  CheckCircle2,
  MapPin,
  Sparkles,
  Check,
  Copy,
  Eye,
  EyeOff,
} from 'lucide-react'
import { buildA11yFixPrompt, buildA11yReportMarkdown } from '@/lib/a11yAuditor'
import { copyTextToClipboard } from '@/lib/clipboard'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { cn } from '@/lib/utils'
import type { A11yIssue, A11yReport, A11yRuleId } from '@/types'
import type { I18nMessages, Locale } from '@/i18n'

interface A11yViewProps {
  report: A11yReport | null
  isScanning: boolean
  showPins: boolean
  locale?: Locale
  onRescan: () => void
  onTogglePins: () => void
  onLocateSelector: (selector: string) => void
  t: I18nMessages['a11y']
  tSidepanel: I18nMessages['sidepanel']
}

type FilterMode = 'all' | 'error' | 'warning'

function getRuleCopy(ruleId: A11yRuleId, t: I18nMessages['a11y']) {
  switch (ruleId) {
    case 'contrast':
      return t.rules.contrast
    case 'img-alt':
      return t.rules.imgAlt
    case 'button-name':
      return t.rules.buttonName
    case 'link-name':
      return t.rules.linkName
    case 'input-label':
      return t.rules.inputLabel
    case 'heading-order':
      return t.rules.headingOrder
    case 'tap-target':
      return t.rules.tapTarget
    case 'doc-meta':
      return t.rules.docMeta
  }
}

/**
 * 侧边栏无障碍体检（A11y Audit）视图
 * - 8 类 WCAG 2.1/2.2 自动化检测 + 健康分 + 页内问题编号标注 + 一键定位 + 一键复制中英文 AI 修复 Prompt
 */
export function A11yView({
  report,
  isScanning,
  showPins,
  locale = 'en',
  onRescan,
  onTogglePins,
  onLocateSelector,
  t,
  tSidepanel,
}: A11yViewProps) {
  const [filter, setFilter] = useState<FilterMode>('all')
  const [copiedIssueId, setCopiedIssueId] = useState<string | null>(null)
  const { copied: reportCopied, copy: copyReport } = useCopyToClipboard()

  if (!report) {
    return (
      <div className="p-6 text-center flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-12 h-12 rounded-2xl bg-muted border border-border flex items-center justify-center text-foreground mb-3">
          <Accessibility size={22} />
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

  const scoreColor =
    report.score >= 85
      ? 'text-emerald-500 bg-emerald-500/15 border-emerald-500/30'
      : report.score >= 65
        ? 'text-amber-500 bg-amber-500/15 border-amber-500/30'
        : 'text-red-500 bg-red-500/15 border-red-500/30'

  const filteredIssues = report.issues.filter((issue) => {
    if (filter === 'all') return true
    if (filter === 'error') return issue.severity === 'error'
    return issue.severity === 'warning' || issue.severity === 'info'
  })

  const handleCopyFix = (issue: A11yIssue) => {
    const prompt = buildA11yFixPrompt(issue, report.pageUrl, locale)
    void copyTextToClipboard(prompt)
    setCopiedIssueId(issue.id)
    setTimeout(() => setCopiedIssueId((prev) => (prev === issue.id ? null : prev)), 1500)
  }

  const handleCopyReport = () => {
    const md = buildA11yReportMarkdown(report, locale)
    void copyReport(md)
  }

  const filterOptions: Array<{ id: FilterMode; label: string; count: number }> = [
    { id: 'all', label: t.filterAll, count: report.issues.length },
    { id: 'error', label: t.filterError, count: report.counts.error },
    {
      id: 'warning',
      label: t.filterWarning,
      count: report.counts.warning + report.counts.info,
    },
  ]

  return (
    <div className="pb-4">
      {/* 顶部无障碍评分概览栏 */}
      <div className="px-3.5 py-3 border-b border-border bg-muted/35 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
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
                {report.scannedElements} {t.nodesScanned} · {report.counts.error}E / {report.counts.warning}W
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

        {/* 快捷动作行：页内编号标注 + 复制 Markdown 报告 */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onTogglePins}
            disabled={report.issues.length === 0}
            className={cn(
              'h-7 inline-flex items-center justify-center gap-1.5 px-2 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed',
              showPins
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background text-foreground border-border hover:bg-accent'
            )}
          >
            {showPins ? <EyeOff size={12} className="shrink-0" /> : <Eye size={12} className="shrink-0" />}
            <span className="truncate">{showPins ? t.hidePins : t.showPins}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyReport}
            className="h-7 inline-flex items-center justify-center gap-1.5 px-2 rounded-md text-[11px] font-medium bg-background text-foreground border border-border hover:bg-accent transition-colors cursor-pointer whitespace-nowrap"
          >
            {reportCopied ? (
              <Check size={12} className="text-success shrink-0" />
            ) : (
              <Copy size={12} className="shrink-0" />
            )}
            <span className="truncate">{reportCopied ? tSidepanel.copied : t.copyReport}</span>
          </button>
        </div>
      </div>

      {/* 严重程度筛选条 */}
      {report.issues.length > 0 && (
        <div className="px-3.5 py-2 border-b border-border flex items-center gap-1.5">
          {filterOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={cn(
                'flex-1 py-1 px-2 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
                filter === opt.id
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-muted text-muted-foreground border-border hover:text-foreground'
              )}
            >
              {opt.label} ({opt.count})
            </button>
          ))}
        </div>
      )}

      {/* 问题列表 */}
      <div className="p-3 space-y-2">
        {filteredIssues.length === 0 ? (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={15} className="shrink-0" />
            <span>{t.clean}</span>
          </div>
        ) : (
          filteredIssues.map((issue) => {
            const globalIndex = report.issues.indexOf(issue) + 1
            const copy = getRuleCopy(issue.ruleId, t)
            const isCopied = copiedIssueId === issue.id
            return (
              <div
                key={issue.id}
                className="p-2.5 rounded-lg bg-muted/70 border border-border/75 space-y-2"
              >
                <div className="flex items-start gap-2 min-w-0">
                  {issue.severity === 'error' ? (
                    <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
                  ) : issue.severity === 'warning' ? (
                    <AlertTriangle size={14} className="text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <Info size={14} className="text-sky-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-foreground truncate">
                        #{globalIndex} {copy.title}
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-background border border-border font-mono text-[9.5px] text-muted-foreground shrink-0 whitespace-nowrap">
                        {issue.wcag}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-foreground/90 break-all mt-0.5">
                      {issue.detail}
                    </div>
                    <div className="text-[10.5px] text-muted-foreground leading-relaxed mt-1">
                      {copy.hint}
                    </div>
                  </div>
                </div>

                {/* 单条问题操作行：页面定位 + 一键复制 AI 修复 Prompt */}
                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-border/50">
                  {issue.selector && (
                    <button
                      type="button"
                      onClick={() => onLocateSelector(issue.selector!)}
                      title={issue.selector}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-background border border-border text-[10.5px] font-medium text-muted-foreground hover:text-foreground cursor-pointer whitespace-nowrap"
                    >
                      <MapPin size={11} />
                      <span>{t.locate}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopyFix(issue)}
                    className={cn(
                      'inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-semibold cursor-pointer whitespace-nowrap transition-opacity hover:opacity-90',
                      isCopied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-primary text-primary-foreground'
                    )}
                  >
                    {isCopied ? <Check size={11} /> : <Sparkles size={11} />}
                    <span>{isCopied ? tSidepanel.copied : t.copyFixPrompt}</span>
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
