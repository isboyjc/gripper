import type React from 'react'

/**
 * 工具 ID 类型
 */
export type ToolId =
  | 'select-parent'
  | 'select-child'
  | 'inspector'
  | 'inspect-all'
  | 'search'
  | 'eyedropper'
  | 'screenshot'
  | 'region-screenshot'
  | 'full-screenshot'
  | 'layout-visualizer'
  | 'ruler-guides'
  | 'design-overlay'
  | 'sidepanel'
  | 'shortcuts'
  | 'pause'
  | 'minimize'
  | 'power'

/**
 * 工具配置
 */
export interface Tool {
  id: ToolId
  label: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  shortcut?: string
  toggle?: boolean
  group?: 'navigation' | 'tools' | 'view' | 'control'
}

/**
 * 主题模式
 */
export type ThemeMode = 'light' | 'dark' | 'system'

/**
 * 颜色格式
 */
export type ColorFormat = 'HEX/HEXA' | 'RGB/RGBA' | 'HSL/HSLA' | 'OKLCH' | 'Tailwind'

/**
 * Copy for AI 提示词模式
 */
export type AIPromptMode = 'replicate' | 'fix' | 'spec'

/**
 * 框架组件探测结果（由 MAIN world pageBridge 提取）
 */
export interface FrameworkInfo {
  framework: 'react' | 'vue' | 'svelte' | 'astro'
  componentName: string
  componentStack: string[]
  sourceFile?: string
  sourceLine?: number
  sourceColumn?: number
}

/**
 * 元素盒模型信息
 */
export interface BoxModelInfo {
  margin: { top: number; right: number; bottom: number; left: number }
  border: { top: number; right: number; bottom: number; left: number }
  padding: { top: number; right: number; bottom: number; left: number }
  content: { width: number; height: number }
}

/**
 * WCAG 对比度信息
 */
export interface ContrastInfo {
  ratio: number
  aa: boolean
  aaLarge: boolean
  aaa: boolean
  level: 'AAA' | 'AA' | 'AA Large' | 'Fail'
  foreground: string
  background: string
}

/**
 * 颜色信息
 */
export interface ColorInfo {
  name?: string
  hex: string
  rgb: string
  hsl: string
  oklch?: string
  tailwind?: string
  alpha?: number
  property: string
  count?: number
}

/**
 * 吸管取色历史记录
 */
export interface PickedColorEntry {
  hex: string
  rgb: string
  hsl: string
  oklch: string
  tailwind: string
  timestamp: number
}

/**
 * 排版信息
 */
export interface TypographyInfo {
  fontFamily: string
  fontSize: string
  fontWeight: string
  lineHeight: string
  letterSpacing: string
  textAlign?: string
  textTransform?: string
  color?: string
  fontUrl?: string
  isLoaded?: boolean
  previewText?: string
}

/**
 * 资源信息
 */
export interface AssetInfo {
  type: 'image' | 'svg' | 'video' | 'audio' | 'font'
  url: string
  size?: { width: number; height: number }
  fileSize?: number
  content?: string
  selector?: string
}

/**
 * 文档节点信息
 */
export interface DocumentNode {
  tagName: string
  id?: string
  className?: string
  ancestorOffset?: number
  childIndex?: number
  inShadowDom?: boolean
}

/**
 * 选中元素信息
 */
export interface SelectedElementInfo {
  tagName: string
  className?: string
  id?: string
  selector: string
  inShadowDom?: boolean
  frameworkInfo?: FrameworkInfo
  domSnippet?: string
  dimensions?: { width: number; height: number }
  position?: { x: number; y: number }
  boxModel: BoxModelInfo
  computedStyles?: Record<string, string>
  tailwindClasses?: string
  textContent?: string
  colors: ColorInfo[]
  contrast?: ContrastInfo
  typography: TypographyInfo[]
  assets?: AssetInfo[]
  ancestors?: DocumentNode[]
  children?: DocumentNode[]
  pageUrl?: string
  pageTitle?: string
  pageLanguage?: 'zh' | 'ja' | 'ko' | 'ar' | 'en'
}

/**
 * 整站 Design Token 色彩项
 */
export interface DesignTokenColor {
  hex: string
  rgb: string
  hsl: string
  oklch: string
  tailwind: string
  count: number
  role: 'brand' | 'surface' | 'text' | 'border'
}

/**
 * Design Lint 一致性体检问题项
 */
export interface DesignLintIssue {
  id: string
  kind: 'contrast' | 'near-color' | 'outlier-radius' | 'font-count'
  severity: 'error' | 'warning' | 'info'
  value: string
  detail: string
  selector?: string
}

/**
 * 整站 Design System 报告
 */
export interface DesignSystemReport {
  pageUrl: string
  pageTitle: string
  scannedElements: number
  score: number
  gridBase: '4px' | 'custom'
  colors: DesignTokenColor[]
  fonts: Array<{ name: string; count: number; isLoaded: boolean }>
  typeScale: Array<{
    fontFamily: string
    fontSize: string
    fontSizePx: number
    fontWeight: string
    lineHeight: string
    count: number
  }>
  radii: Array<{ value: string; px: number; count: number }>
  spacings: Array<{ value: string; px: number; count: number }>
  shadows: Array<{ value: string; count: number }>
  lintIssues: DesignLintIssue[]
  scannedAt: number
}

export type DesignTokenExportFormat = 'tailwind-v4' | 'css-vars' | 'w3c-json' | 'ai-markdown'

/**
 * 无障碍体检规则类型
 */
export type A11yRuleId =
  | 'contrast'
  | 'img-alt'
  | 'button-name'
  | 'link-name'
  | 'input-label'
  | 'heading-order'
  | 'tap-target'
  | 'doc-meta'

export type A11ySeverity = 'error' | 'warning' | 'info'

export interface A11yIssue {
  id: string
  ruleId: A11yRuleId
  wcag: string
  severity: A11ySeverity
  selector?: string
  detail: string
  snippet?: string
}

export interface A11yReport {
  pageUrl: string
  pageTitle: string
  scannedElements: number
  score: number
  counts: {
    error: number
    warning: number
    info: number
  }
  issues: A11yIssue[]
  scannedAt: number
}

export type DesignOverlayBlendMode = 'normal' | 'difference' | 'split'

export interface GuideLine {
  id: string
  axis: 'x' | 'y'
  position: number
}

/**
 * 截图设置
 */
export interface ScreenshotSettings {
  showWatermark: boolean
  includeTimestamp: boolean
  expandCaptureArea: boolean
  showGridOverlay: boolean
}
