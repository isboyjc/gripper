import { CollapsibleSection } from '../components'
import type { BoxModelInfo } from '@/types'
import type { I18nMessages } from '@/i18n'

interface BoxModelProps {
  title?: string
  info?: BoxModelInfo
  expanded: boolean
  onToggle: () => void
  labels?: I18nMessages['boxModel']
}

/**
 * 盒模型可视化组件（支持国际化标签与精准 Content 尺寸显示）
 */
export function BoxModel({ title = 'Box Model', info, expanded, onToggle, labels }: BoxModelProps) {
  if (!info) return null

  const { margin, border, padding, content } = info
  const formatValue = (value: number) => (value === 0 ? '-' : Math.round(value))

  return (
    <CollapsibleSection title={title} expanded={expanded} onToggle={onToggle}>
      <div className="p-3">
        <div className="relative font-mono text-[10px] font-semibold">
          {/* Margin */}
          <div
            className="relative border-2 border-dashed p-2 rounded-md"
            style={{
              borderColor: '#f97316',
              color: '#ea580c',
              backgroundColor: 'rgba(251, 146, 60, 0.14)',
            }}
          >
            <span className="absolute top-0.5 left-1.5 italic text-[9px] font-normal" style={{ color: '#f97316' }}>
              {labels?.margin || 'Margin'}
            </span>
            <div className="text-center h-5 flex items-center justify-center">
              {formatValue(margin.top)}
            </div>

            {/* Border */}
            <div
              className="relative border-2 p-2 mx-4 rounded"
              style={{
                borderColor: '#eab308',
                color: '#ca8a04',
                backgroundColor: 'rgba(234, 179, 8, 0.14)',
              }}
            >
              <span className="absolute top-0.5 left-1.5 italic text-[9px] font-normal" style={{ color: '#eab308' }}>
                {labels?.border || 'Border'}
              </span>
              <div className="text-center h-5 flex items-center justify-center">
                {formatValue(border.top)}
              </div>

              {/* Padding */}
              <div
                className="relative border-2 border-dashed p-2 mx-4 rounded"
                style={{
                  borderColor: '#22c55e',
                  color: '#16a34a',
                  backgroundColor: 'rgba(34, 197, 94, 0.14)',
                }}
              >
                <span className="absolute top-0.5 left-1.5 italic text-[9px] font-normal" style={{ color: '#22c55e' }}>
                  {labels?.padding || 'Padding'}
                </span>
                <div className="text-center h-5 flex items-center justify-center">
                  {formatValue(padding.top)}
                </div>

                {/* Content */}
                <div className="flex items-center justify-center mx-4">
                  <span className="w-6 text-center shrink-0">{formatValue(padding.left)}</span>
                  <div
                    className="flex-1 border-2 border-dashed py-2.5 px-2 text-center min-w-[76px] rounded"
                    style={{
                      borderColor: '#3b82f6',
                      color: '#2563eb',
                      backgroundColor: 'rgba(59, 130, 246, 0.18)',
                    }}
                  >
                    <span className="text-[11px]">
                      {content.width} × {content.height}
                    </span>
                  </div>
                  <span className="w-6 text-center shrink-0">{formatValue(padding.right)}</span>
                </div>

                <div className="text-center h-5 flex items-center justify-center">
                  {formatValue(padding.bottom)}
                </div>
              </div>

              <div className="text-center h-5 flex items-center justify-center">
                {formatValue(border.bottom)}
              </div>
              <span className="absolute top-1/2 left-0.5 -translate-y-1/2 w-4 text-center">
                {formatValue(border.left)}
              </span>
              <span className="absolute top-1/2 right-0.5 -translate-y-1/2 w-4 text-center">
                {formatValue(border.right)}
              </span>
            </div>

            <div className="text-center h-5 flex items-center justify-center">
              {formatValue(margin.bottom)}
            </div>
            <span className="absolute top-1/2 left-0.5 -translate-y-1/2 w-4 text-center">
              {formatValue(margin.left)}
            </span>
            <span className="absolute top-1/2 right-0.5 -translate-y-1/2 w-4 text-center">
              {formatValue(margin.right)}
            </span>
          </div>
        </div>
      </div>
    </CollapsibleSection>
  )
}
