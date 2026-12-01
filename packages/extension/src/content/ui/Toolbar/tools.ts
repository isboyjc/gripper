import {
  ChevronUp,
  ChevronDown,
  Pointer,
  Hand,
  Search,
  Pipette,
  Camera,
  Crop,
  GalleryVertical,
  Grid3x3,
  Ruler,
  Blend,
  PanelRight,
  Keyboard,
  Pause,
  Play,
  Power,
  Minus,
} from 'lucide-react'
import type { Tool, ToolId } from '@/types'

/**
 * 工具栏完整配置（支持元素截图 + 框选截图 + 快捷键速查）
 */
export const tools: Tool[] = [
  // 导航组
  {
    id: 'select-parent',
    label: 'selectParent',
    icon: ChevronUp,
    shortcut: '↑',
    group: 'navigation',
  },
  {
    id: 'select-child',
    label: 'selectChild',
    icon: ChevronDown,
    shortcut: '↓',
    group: 'navigation',
  },

  // 工具组
  {
    id: 'inspector',
    label: 'inspector',
    icon: Pointer,
    shortcut: 'V',
    toggle: true,
    group: 'tools',
  },
  {
    id: 'inspect-all',
    label: 'inspectAll',
    icon: Hand,
    shortcut: 'A',
    toggle: true,
    group: 'tools',
  },
  {
    id: 'search',
    label: 'search',
    icon: Search,
    shortcut: 'F',
    toggle: true,
    group: 'tools',
  },
  {
    id: 'eyedropper',
    label: 'eyedropper',
    icon: Pipette,
    shortcut: 'I',
    toggle: true,
    group: 'tools',
  },
  {
    id: 'screenshot',
    label: 'screenshot',
    icon: Camera,
    shortcut: 'C',
    group: 'tools',
  },
  {
    id: 'region-screenshot',
    label: 'regionScreenshot',
    icon: Crop,
    shortcut: 'Shift+C',
    toggle: true,
    group: 'tools',
  },
  {
    id: 'full-screenshot',
    label: 'fullScreenshot',
    icon: GalleryVertical,
    shortcut: 'Shift+S',
    group: 'tools',
  },
  {
    id: 'layout-visualizer',
    label: 'layoutVisualizer',
    icon: Grid3x3,
    shortcut: 'G',
    toggle: true,
    group: 'tools',
  },
  {
    id: 'ruler-guides',
    label: 'rulerGuides',
    icon: Ruler,
    shortcut: 'Shift+M',
    toggle: true,
    group: 'tools',
  },
  {
    id: 'design-overlay',
    label: 'designOverlay',
    icon: Blend,
    shortcut: 'Shift+D',
    toggle: true,
    group: 'tools',
  },

  // 视图组
  {
    id: 'sidepanel',
    label: 'sidepanel',
    icon: PanelRight,
    shortcut: 'S',
    group: 'view',
  },
  {
    id: 'shortcuts',
    label: 'shortcuts',
    icon: Keyboard,
    shortcut: '?',
    toggle: true,
    group: 'view',
  },

  // 控制组
  {
    id: 'pause',
    label: 'pause',
    icon: Pause,
    shortcut: 'P',
    toggle: true,
    group: 'control',
  },
  {
    id: 'minimize',
    label: 'minimize',
    icon: Minus,
    group: 'control',
  },
  {
    id: 'power',
    label: 'close',
    icon: Power,
    shortcut: 'Esc',
    group: 'control',
  },
]

export function getToolsByGroup(group: Tool['group']): Tool[] {
  return tools.filter((tool) => tool.group === group)
}

export function getPausePlayIcon(isPaused: boolean) {
  return isPaused ? Play : Pause
}

export function getToolById(id: ToolId): Tool | undefined {
  return tools.find((tool) => tool.id === id)
}
