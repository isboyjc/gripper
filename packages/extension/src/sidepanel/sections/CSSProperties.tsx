import { useState } from 'react'
import { Copy, Check, SlidersHorizontal, RotateCcw, Search } from 'lucide-react'
import { CollapsibleSection } from '../components'
import { TailwindIcon } from '@/components/TailwindIcon'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { cn } from '@/lib/utils'
import type { I18nMessages } from '@/i18n'

interface CSSPropertiesProps {
  title?: string
  styles?: Record<string, string>
  tailwindClasses?: string
  expanded: boolean
  onToggle: () => void
  onApplyInlineStyle?: (property: string, value: string) => void
  onResetInlineStyles?: () => void
  t?: I18nMessages['sidepanel']
}

function CSSValue({ value }: { value: string }) {
  if (/^-?\d+(\.\d+)?(px|em|rem|%|vh|vw|deg|s|ms)?$/.test(value)) {
    return <span className="text-warning">{value}</span>
  }
  if (/^(#|rgb|hsl|oklch)/.test(value)) {
    return <span className="text-success">{value}</span>
  }
  if (value.startsWith('"') || value.startsWith("'")) {
    return <span className="text-success">{value}</span>
  }
  if (['block', 'flex', 'inline-flex', 'grid', 'inline-grid', 'inline', 'none', 'auto'].includes(value)) {
    return <span className="text-info">{value}</span>
  }
  return <span className="text-foreground">{value}</span>
}

const LIVE_EDIT_FIELDS = [
  { prop: 'padding', label: 'Padding', placeholder: '12px 16px' },
  { prop: 'margin', label: 'Margin', placeholder: '0px' },
  { prop: 'font-size', label: 'Font Size', placeholder: '16px' },
  { prop: 'border-radius', label: 'Radius', placeholder: '8px' },
  { prop: 'color', label: 'Color', placeholder: '#ffffff' },
  { prop: 'background-color', label: 'Bg Color', placeholder: '#18181b' },
] as const

/**
 * CSS & Tailwind 属性面板（支持 Tailwind 一键切换复制、属性过滤、单行点击复制与实时样式微调）
 */
export function CSSProperties({
  title = 'CSS & Tailwind',
  styles,
  tailwindClasses,
  expanded,
  onToggle,
  onApplyInlineStyle,
  onResetInlineStyles,
  t,
}: CSSPropertiesProps) {
  const [tab, setTab] = useState<'css' | 'tailwind'>('css')
  const [filter, setFilter] = useState('')
  const [copiedProp, setCopiedProp] = useState<string | null>(null)
  const [showLiveEdit, setShowLiveEdit] = useState(false)
  const [edits, setEdits] = useState<Record<string, string>>({})
  const { copied, copy } = useCopyToClipboard()
  const { copied: diffCopied, copy: copyDiff } = useCopyToClipboard()

  if (!styles || Object.keys(styles).length === 0) return null

  const entries = Object.entries(styles)
  const filteredEntries = filter.trim()
    ? entries.filter(
        ([prop, val]) =>
          prop.toLowerCase().includes(filter.toLowerCase()) ||
          val.toLowerCase().includes(filter.toLowerCase())
      )
    : entries

  const cssText = entries.map(([prop, value]) => `${prop}: ${value};`).join('\n')
  const activeCopyText = tab === 'tailwind' ? tailwindClasses || '' : cssText

  const handleCopySingleProp = (prop: string, value: string) => {
    navigator.clipboard?.writeText(`${prop}: ${value};`).catch(() => {})
    setCopiedProp(prop)
    setTimeout(() => setCopiedProp((prev) => (prev === prop ? null : prev)), 1200)
  }

  const handleEditChange = (prop: string, value: string) => {
    setEdits((prev) => ({ ...prev, [prop]: value }))
    onApplyInlineStyle?.(prop, value)
  }

  const handleReset = () => {
    setEdits({})
    onResetInlineStyles?.()
  }

  const diffText = Object.entries(edits)
    .filter(([, val]) => val.trim() !== '')
    .map(([prop, val]) => `${prop}: ${val};`)
    .join('\n')

  return (
    <CollapsibleSection
      title={title}
      expanded={expanded}
      onToggle={onToggle}
      action={
        <div className="flex items-center gap-1">
          <div className="flex rounded bg-muted p-0.5 border border-border">
            <button
              type="button"
              onClick={() => setTab('css')}
              className={cn(
                'px-1.5 py-0.5 text-[10px] font-mono rounded cursor-pointer transition-colors',
                tab === 'css'
                  ? 'bg-background text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              CSS
            </button>
            <button
              type="button"
              onClick={() => setTab('tailwind')}
              className={cn(
                'inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono rounded cursor-pointer transition-colors',
                tab === 'tailwind'
                  ? 'bg-background text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <TailwindIcon size={11} className="text-sky-500 shrink-0" />
              <span>Tailwind</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => copy(activeCopyText)}
            className="p-1 rounded hover:bg-accent cursor-pointer"
            aria-label={tab === 'tailwind' ? t?.copyTailwind || 'Copy Tailwind' : t?.copyAllStyles || 'Copy CSS'}
            title={tab === 'tailwind' ? t?.copyTailwind || 'Copy Tailwind' : t?.copyAllStyles || 'Copy CSS'}
          >
            {copied ? (
              <Check size={14} className="text-success" />
            ) : (
              <Copy size={14} className="text-muted-foreground" />
            )}
          </button>
        </div>
      }
    >
      <div className="p-3 space-y-2.5">
        {tab === 'css' ? (
          <>
            {/* 搜索过滤 + 实时微调开关 */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search
                  size={12}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
                />
                <input
                  type="text"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder={t?.filterCss || 'Filter properties...'}
                  className="w-full pl-6 pr-2 py-1 text-xs rounded bg-muted border border-border text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              {onApplyInlineStyle && (
                <button
                  type="button"
                  onClick={() => setShowLiveEdit((prev) => !prev)}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] border cursor-pointer transition-colors',
                    showLiveEdit
                      ? 'bg-info/15 border-info/40 text-info font-medium'
                      : 'bg-muted border-border text-muted-foreground hover:text-foreground'
                  )}
                >
                  <SlidersHorizontal size={12} />
                  <span>{t?.liveEdit || 'Live Edit'}</span>
                </button>
              )}
            </div>

            {/* 轻量实时样式微调面板 */}
            {showLiveEdit && onApplyInlineStyle && (
              <div className="rounded-md border border-info/30 bg-info/5 p-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {LIVE_EDIT_FIELDS.map((field) => (
                    <label key={field.prop} className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {field.label}
                      </span>
                      <input
                        type="text"
                        value={edits[field.prop] ?? styles[field.prop] ?? ''}
                        onChange={(e) => handleEditChange(field.prop, e.target.value)}
                        placeholder={field.placeholder}
                        className="px-2 py-1 text-[11px] font-mono rounded bg-background border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-info"
                      />
                    </label>
                  ))}
                </div>
                {diffText && (
                  <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-border/60">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-muted hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <RotateCcw size={11} />
                      <span>{t?.resetEdits || 'Reset'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyDiff(diffText)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-primary text-primary-foreground cursor-pointer"
                    >
                      {diffCopied ? <Check size={11} /> : <Copy size={11} />}
                      <span>{diffCopied ? t?.copied || 'Copied' : t?.copyDiff || 'Copy Diff'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* CSS 代码块（点击任意行即可复制该条属性） */}
            <div className="text-xs font-mono leading-relaxed bg-muted rounded-md p-2.5 space-y-0.5">
              {filteredEntries.map(([prop, value], index) => (
                <button
                  key={prop}
                  type="button"
                  onClick={() => handleCopySingleProp(prop, value)}
                  className="w-full flex items-start text-left rounded px-1 py-0.5 hover:bg-accent/70 cursor-pointer transition-colors group"
                  title={`${t?.copy || 'Copy'}: ${prop}: ${value};`}
                >
                  <span className="text-muted-foreground select-none w-5 mr-2 text-right shrink-0">
                    {index + 1}
                  </span>
                  <span className="break-all flex-1">
                    <span className="text-info">{prop}</span>
                    <span className="text-muted-foreground">: </span>
                    <CSSValue value={value} />
                    <span className="text-muted-foreground">;</span>
                  </span>
                  {copiedProp === prop && (
                    <Check size={12} className="text-success ml-1 shrink-0 mt-0.5" />
                  )}
                </button>
              ))}
            </div>
          </>
        ) : (
          /* Tailwind CSS 类名视图 */
          <div className="space-y-2">
            {tailwindClasses ? (
              <div className="flex flex-wrap gap-1.5 bg-muted rounded-md p-2.5">
                {tailwindClasses.split(' ').map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => copy(cls)}
                    className="px-1.5 py-0.5 rounded bg-background border border-border font-mono text-[11px] text-info hover:border-info cursor-pointer transition-colors"
                    title={`${t?.copy || 'Copy'} ${cls}`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">-</p>
            )}
          </div>
        )}
      </div>
    </CollapsibleSection>
  )
}
