import { useState } from 'react'
import { Copy, Check, Download } from 'lucide-react'
import { CollapsibleSection } from '../components'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import type { TypographyInfo } from '@/types'
import type { I18nMessages } from '@/i18n'

interface TypographyListProps {
  title?: string
  typography?: TypographyInfo[]
  expanded: boolean
  onToggle: () => void
  t?: I18nMessages['sidepanel']
}

function isSystemFont(fontFamily: string): boolean {
  const systemFonts = [
    'system-ui', '-apple-system', 'blinkmacsystemfont', 'segoe ui', 'roboto',
    'helvetica', 'arial', 'sans-serif', 'serif', 'monospace', 'cursive', 'fantasy',
    'times new roman', 'georgia', 'verdana', 'tahoma', 'trebuchet ms',
    'courier new', 'ui-monospace', 'ui-sans-serif', 'ui-serif', 'ui-rounded',
    'pingfang sc', 'microsoft yahei', 'hiragino sans gb',
  ]
  const primary = fontFamily.split(',')[0].toLowerCase().replace(/['"]/g, '').trim()
  return systemFonts.includes(primary)
}

function TypographyCard({ info, t }: { info: TypographyInfo; t?: I18nMessages['sidepanel'] }) {
  const { copied: cssCopied, copy: copyCss } = useCopyToClipboard()

  const fontName = info.fontFamily.split(',')[0].replace(/['"]/g, '').trim()
  const isSystem = isSystemFont(info.fontFamily)
  const previewText = info.previewText || 'AaBbCcDdEeFf'

  const cssText = `font-family: ${info.fontFamily};
font-size: ${info.fontSize};
font-weight: ${info.fontWeight};
line-height: ${info.lineHeight};
letter-spacing: ${info.letterSpacing};`

  const handleDownloadFont = () => {
    if (!info.fontUrl) return
    chrome.downloads?.download({ url: info.fontUrl, saveAs: false }).catch(() => {
      window.open(info.fontUrl, '_blank', 'noopener,noreferrer')
    })
  }

  return (
    <div className="p-3 bg-muted rounded-lg border border-border/50">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-foreground truncate" title={fontName}>
            {fontName}
          </span>
          {info.isLoaded ? (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-emerald-500/15 text-emerald-500 shrink-0">
              {t?.fontLoaded || 'Loaded'}
            </span>
          ) : isSystem ? (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-background text-muted-foreground shrink-0">
              {t?.fontSystem || 'System'}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {info.fontUrl && (
            <button
              type="button"
              onClick={handleDownloadFont}
              className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label={t?.downloadFont || 'Download Font'}
              title={t?.downloadFont || 'Download Font'}
            >
              <Download size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={() => copyCss(cssText)}
            className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label={t?.copyCss || 'Copy CSS'}
            title={t?.copyCss || 'Copy CSS'}
          >
            {cssCopied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
          </button>
        </div>
      </div>

      {/* 预览 */}
      <div
        className="py-2.5 px-2 rounded text-center overflow-hidden text-foreground bg-background/60 border border-border/40"
        style={{
          fontFamily: info.fontFamily,
          fontSize: '18px',
          fontWeight: parseInt(info.fontWeight, 10) || 400,
          lineHeight: 1.3,
        }}
      >
        {previewText}
      </div>

      {/* 属性列表 */}
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t?.size || 'Size'}</span>
          <span className="text-foreground font-mono">{info.fontSize}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t?.weight || 'Weight'}</span>
          <span className="text-foreground font-mono">{info.fontWeight}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t?.lineHeight || 'Line Height'}</span>
          <span className="text-foreground font-mono">{info.lineHeight}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t?.letterSpacing || 'Letter Spacing'}</span>
          <span className="text-foreground font-mono">{info.letterSpacing}</span>
        </div>
      </div>
    </div>
  )
}

export function TypographyList({
  title = 'Typography Styles',
  typography,
  expanded,
  onToggle,
  t,
}: TypographyListProps) {
  const { copied, copy } = useCopyToClipboard()
  const [showAll, setShowAll] = useState(false)

  const safeTypography = typography || []
  if (safeTypography.length === 0) return null

  const VISIBLE_COUNT = 3
  const hasMore = safeTypography.length > VISIBLE_COUNT
  const visibleItems = showAll ? safeTypography : safeTypography.slice(0, VISIBLE_COUNT)

  const cssText = safeTypography
    .map(
      (item) =>
        `font-family: ${item.fontFamily};\nfont-size: ${item.fontSize};\nfont-weight: ${item.fontWeight};\nline-height: ${item.lineHeight};`
    )
    .join('\n\n')

  return (
    <CollapsibleSection
      title={`${safeTypography.length} ${title}`}
      expanded={expanded}
      onToggle={onToggle}
      action={
        <button
          type="button"
          onClick={() => copy(cssText)}
          className="p-1 rounded hover:bg-accent cursor-pointer"
          aria-label={t?.copy || 'Copy'}
          title={t?.copy || 'Copy'}
        >
          {copied ? (
            <Check size={14} className="text-success" />
          ) : (
            <Copy size={14} className="text-muted-foreground" />
          )}
        </button>
      }
    >
      <div className="p-3 space-y-2.5">
        {visibleItems.map((info, index) => (
          <TypographyCard key={`${info.fontFamily}-${info.fontSize}-${index}`} info={info} t={t} />
        ))}

        {hasMore && (
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="text-xs text-muted-foreground hover:text-foreground underline transition-colors cursor-pointer"
          >
            {showAll
              ? t?.collapse || 'Collapse'
              : `${t?.showAll || 'Show all'} (${safeTypography.length - VISIBLE_COUNT} ${t?.more || 'more'})`}
          </button>
        )}
      </div>
    </CollapsibleSection>
  )
}
