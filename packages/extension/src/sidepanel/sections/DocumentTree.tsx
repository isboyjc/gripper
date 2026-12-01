import { ChevronRight, ChevronUp, ChevronDown } from 'lucide-react'
import { CollapsibleSection } from '../components'
import { cn } from '@/lib/utils'
import type { DocumentNode } from '@/types'
import type { I18nMessages } from '@/i18n'

interface DocumentTreeProps {
  title?: string
  tagName: string
  id?: string
  className?: string
  ancestors?: DocumentNode[]
  children?: DocumentNode[]
  expanded: boolean
  onToggle: () => void
  onSelectParent?: () => void
  onSelectChild?: () => void
  onSelectAncestor?: (ancestorOffset: number) => void
  onSelectChildAt?: (childIndex: number) => void
  canSelectParent?: boolean
  canSelectChild?: boolean
  t?: I18nMessages['toolbar']
}

function formatNode(node: DocumentNode): string {
  let text = node.tagName.toLowerCase()
  if (node.id) text += `#${node.id}`
  if (node.className) {
    const classes = node.className.split(' ').filter(Boolean).slice(0, 3)
    if (classes.length > 0) text += `.${classes.join('.')}`
  }
  return text
}

function NodeItem({
  node,
  depth = 0,
  isSelected = false,
  onClick,
}: {
  node: DocumentNode
  depth?: number
  isSelected?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isSelected && !onClick}
      className={cn(
        'w-full flex items-center gap-1 py-1 px-2 rounded text-xs font-mono text-left',
        'transition-colors',
        isSelected
          ? 'bg-info/15 text-info font-semibold cursor-default'
          : 'hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer'
      )}
      style={{ paddingLeft: `${Math.min(depth, 6) * 14 + 8}px` }}
    >
      {depth > 0 && (
        <span className="text-muted-foreground/40 mr-1 select-none">
          {'│'.repeat(Math.min(depth, 6))}
        </span>
      )}
      <ChevronRight size={12} className="text-muted-foreground/50 shrink-0" />
      <span className="truncate flex-1">{formatNode(node)}</span>
      {node.inShadowDom && (
        <span className="px-1 py-0.2 rounded text-[9px] bg-teal-500/15 text-teal-600 dark:text-teal-400 shrink-0">
          #shadow
        </span>
      )}
    </button>
  )
}

/**
 * 文档树组件（修复 #id#id 拼接问题，支持点击任意祖先/直接子节点直达）
 */
export function DocumentTree({
  title = 'Document',
  tagName,
  id,
  className,
  ancestors = [],
  children = [],
  expanded,
  onToggle,
  onSelectParent,
  onSelectChild,
  onSelectAncestor,
  onSelectChildAt,
  canSelectParent = false,
  canSelectChild = false,
  t,
}: DocumentTreeProps) {
  const currentNode: DocumentNode = { tagName, id, className }

  return (
    <CollapsibleSection
      title={title}
      expanded={expanded}
      onToggle={onToggle}
      action={
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSelectParent?.()}
            disabled={!canSelectParent}
            className={cn(
              'p-1 rounded transition-colors',
              canSelectParent
                ? 'hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer'
                : 'text-muted-foreground/30 cursor-not-allowed'
            )}
            aria-label={t?.selectParent || 'Select Parent'}
            title={t?.selectParent || 'Select Parent'}
          >
            <ChevronUp size={14} />
          </button>
          <button
            type="button"
            onClick={() => onSelectChild?.()}
            disabled={!canSelectChild}
            className={cn(
              'p-1 rounded transition-colors',
              canSelectChild
                ? 'hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer'
                : 'text-muted-foreground/30 cursor-not-allowed'
            )}
            aria-label={t?.selectChild || 'Select Child'}
            title={t?.selectChild || 'Select Child'}
          >
            <ChevronDown size={14} />
          </button>
        </div>
      }
    >
      <div className="py-1.5 px-2 space-y-0.5">
        {ancestors.map((node, index) => (
          <NodeItem
            key={`ancestor-${index}`}
            node={node}
            depth={index}
            onClick={() =>
              node.ancestorOffset && onSelectAncestor
                ? onSelectAncestor(node.ancestorOffset)
                : onSelectParent?.()
            }
          />
        ))}

        <NodeItem node={currentNode} depth={ancestors.length} isSelected />

        {children.map((node, index) => (
          <NodeItem
            key={`child-${index}`}
            node={node}
            depth={ancestors.length + 1}
            onClick={() =>
              typeof node.childIndex === 'number' && onSelectChildAt
                ? onSelectChildAt(node.childIndex)
                : onSelectChild?.()
            }
          />
        ))}
      </div>
    </CollapsibleSection>
  )
}
