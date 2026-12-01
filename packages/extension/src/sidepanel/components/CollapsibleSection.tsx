import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CollapsibleSectionProps {
  title: string
  expanded: boolean
  onToggle: () => void
  action?: ReactNode
  children: ReactNode
}

/**
 * 可折叠区域组件（无嵌套交互元素，符合 HTML5 无障碍规范）
 */
export function CollapsibleSection({
  title,
  expanded,
  onToggle,
  action,
  children,
}: CollapsibleSectionProps) {
  return (
    <div className="border-b border-border">
      <div className="flex items-center justify-between px-4 py-2.5 hover:bg-accent/50 transition-colors">
        <button
          type="button"
          onClick={onToggle}
          className="flex flex-1 items-center gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded"
          aria-expanded={expanded}
        >
          <ChevronRight
            size={15}
            className={cn(
              'text-muted-foreground transition-transform duration-150 shrink-0',
              expanded && 'rotate-90'
            )}
          />
          <span className="text-sm font-medium text-foreground truncate">{title}</span>
        </button>

        {action && <div className="flex items-center gap-1 ml-2 shrink-0">{action}</div>}
      </div>

      {expanded && <div>{children}</div>}
    </div>
  )
}
