import { Check, Trash2, Code2 } from 'lucide-react'
import { CollapsibleSection, ColorSwatch } from '../components'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { formatColorValue } from '@/lib/color'
import { cn } from '@/lib/utils'
import type { ColorInfo, ColorFormat, ContrastInfo, PickedColorEntry } from '@/types'
import type { I18nMessages } from '@/i18n'

interface ColorsListProps {
  title?: string
  colors?: ColorInfo[]
  contrast?: ContrastInfo
  pickedHistory?: PickedColorEntry[]
  colorFormat: ColorFormat
  onFormatChange: (format: ColorFormat) => void
  onClearHistory?: () => void
  expanded: boolean
  onToggle: () => void
  t?: I18nMessages['sidepanel']
}

function FormatSelector({
  value,
  onChange,
}: {
  value: ColorFormat
  onChange: (format: ColorFormat) => void
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as ColorFormat)}
      aria-label="Color format"
      className={cn(
        'text-xs px-2 py-0.5 rounded cursor-pointer',
        'bg-muted border border-border',
        'text-foreground',
        'focus:outline-none focus:ring-1 focus:ring-ring'
      )}
    >
      <option value="HEX/HEXA">HEX</option>
      <option value="RGB/RGBA">RGB</option>
      <option value="HSL/HSLA">HSL</option>
      <option value="OKLCH">OKLCH</option>
      <option value="Tailwind">Tailwind</option>
    </select>
  )
}

function ColorItem({ hex, value }: { hex: string; value: string }) {
  const { copied, copy } = useCopyToClipboard()

  return (
    <button
      type="button"
      onClick={() => copy(value)}
      className={cn(
        'flex items-center gap-1.5 px-2 py-1',
        'bg-muted rounded-md cursor-pointer',
        'border border-border/50 hover:border-border transition-colors',
        'text-left max-w-full'
      )}
      title={value}
    >
      <ColorSwatch color={hex} size={14} />
      <span className="text-[11px] font-mono text-foreground flex items-center gap-1 truncate">
        {copied ? <Check size={12} className="text-success" /> : value}
      </span>
    </button>
  )
}

function uniqueColors(colors: ColorInfo[]): ColorInfo[] {
  const seen = new Set<string>()
  return colors.filter((c) => {
    if (seen.has(c.hex)) return false
    seen.add(c.hex)
    return true
  })
}

export function ColorsList({
  title = 'Colors',
  colors,
  contrast,
  pickedHistory = [],
  colorFormat,
  onFormatChange,
  onClearHistory,
  expanded,
  onToggle,
  t,
}: ColorsListProps) {
  const { copied: exported, copy: copyVars } = useCopyToClipboard()

  const safeColors = colors || []
  const textColors = uniqueColors(
    safeColors.filter((c) => c.property === 'text' || c.property === 'color')
  )
  const bgColors = uniqueColors(
    safeColors.filter((c) => c.property === 'background' || c.property === 'background-color')
  )
  const borderColors = uniqueColors(
    safeColors.filter((c) => c.property === 'border' || c.property === 'border-color')
  )

  const uniqueTotal = new Set(safeColors.map((c) => c.hex)).size

  if (uniqueTotal === 0 && pickedHistory.length === 0) return null

  const handleExportCssVars = () => {
    const source = pickedHistory.length > 0 ? pickedHistory : uniqueColors(safeColors)
    const css = `:root {\n${source
      .map((c, idx) => `  --color-${idx + 1}: ${formatColorValue(c, colorFormat)};`)
      .join('\n')}\n}`
    void copyVars(css)
  }

  return (
    <CollapsibleSection
      title={`${uniqueTotal} ${title}`}
      expanded={expanded}
      onToggle={onToggle}
      action={<FormatSelector value={colorFormat} onChange={onFormatChange} />}
    >
      <div className="p-3 space-y-3.5">
        {/* WCAG 对比度检视卡片 */}
        {contrast && (
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/80 border border-border/60">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-8 h-8 rounded flex items-center justify-center text-xs font-bold border border-border shrink-0"
                style={{ color: contrast.foreground, backgroundColor: contrast.background }}
              >
                Aa
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-muted-foreground">
                  {t?.contrastRatio || 'WCAG Contrast'}
                </div>
                <div className="text-xs font-mono font-semibold text-foreground">
                  {contrast.ratio}:1
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0 font-mono text-[10px]">
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded font-semibold',
                  contrast.aa ? 'bg-emerald-500/15 text-emerald-500' : 'bg-red-500/15 text-red-500'
                )}
              >
                AA {contrast.aa ? '✓' : '✕'}
              </span>
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded font-semibold',
                  contrast.aaa
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                AAA {contrast.aaa ? '✓' : '✕'}
              </span>
            </div>
          </div>
        )}

        {/* 吸管取色历史色板 */}
        {pickedHistory.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-xs text-muted-foreground">
                {t?.pickedHistory || 'Picked History'} ({pickedHistory.length})
              </h4>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleExportCssVars}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-muted border border-border text-muted-foreground hover:text-foreground cursor-pointer"
                  title={t?.exportCssVars || 'CSS Vars'}
                >
                  {exported ? <Check size={10} className="text-success" /> : <Code2 size={10} />}
                  <span>{exported ? t?.copied || 'Copied' : t?.exportCssVars || 'CSS Vars'}</span>
                </button>
                {onClearHistory && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="p-1 rounded text-muted-foreground hover:text-destructive cursor-pointer"
                    aria-label={t?.clearHistory || 'Clear'}
                    title={t?.clearHistory || 'Clear'}
                  >
                    <Trash2 size={11} />
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {pickedHistory.map((entry) => (
                <ColorItem
                  key={entry.hex}
                  hex={entry.hex}
                  value={formatColorValue(entry, colorFormat)}
                />
              ))}
            </div>
          </div>
        )}

        {textColors.length > 0 && (
          <div>
            <h4 className="text-xs text-muted-foreground mb-1.5">
              {t?.textColors || 'Text Colors'}
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {textColors.map((color) => (
                <ColorItem
                  key={`text-${color.hex}`}
                  hex={color.hex}
                  value={formatColorValue(color, colorFormat)}
                />
              ))}
            </div>
          </div>
        )}

        {bgColors.length > 0 && (
          <div>
            <h4 className="text-xs text-muted-foreground mb-1.5">
              {t?.bgColors || 'Background Colors'}
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {bgColors.map((color) => (
                <ColorItem
                  key={`bg-${color.hex}`}
                  hex={color.hex}
                  value={formatColorValue(color, colorFormat)}
                />
              ))}
            </div>
          </div>
        )}

        {borderColors.length > 0 && (
          <div>
            <h4 className="text-xs text-muted-foreground mb-1.5">
              {t?.borderColors || 'Border Colors'}
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {borderColors.map((color) => (
                <ColorItem
                  key={`border-${color.hex}`}
                  hex={color.hex}
                  value={formatColorValue(color, colorFormat)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </CollapsibleSection>
  )
}
