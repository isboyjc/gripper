import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { PanelHeader } from '@/sidepanel/PanelHeader'
import { DesignSystemView } from '@/sidepanel/sections/DesignSystemView'
import { QuickInspectorCard } from '@/content/ui/QuickInspectorCard'
import { BreadcrumbHud } from '@/content/ui/BreadcrumbHud'
import { Toast } from '@/content/ui/Toast'
import { getMessages } from '@/i18n'
import type { DesignSystemReport, SelectedElementInfo } from '@/types'

const sampleElement: SelectedElementInfo = {
  tagName: 'button',
  id: 'upgrade-btn',
  className: 'btn-primary',
  selector: 'button#upgrade-btn',
  inShadowDom: true,
  frameworkInfo: {
    framework: 'react',
    componentName: 'UpgradeButton',
    componentStack: ['UpgradeButton', 'Header'],
    sourceFile: 'src/components/UpgradeButton.tsx',
    sourceLine: 24,
  },
  domSnippet: '<button id="upgrade-btn">Upgrade</button>',
  dimensions: { width: 120, height: 36 },
  position: { x: 100, y: 80 },
  boxModel: {
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
    border: { top: 0, right: 0, bottom: 0, left: 0 },
    padding: { top: 8, right: 16, bottom: 8, left: 16 },
    content: { width: 88, height: 20 },
  },
  computedStyles: {
    display: 'inline-flex',
    'background-color': 'rgb(59, 130, 246)',
    color: 'rgb(255, 255, 255)',
  },
  tailwindClasses: 'inline-flex px-4 py-2 bg-blue-500 text-white',
  colors: [
    {
      hex: '#3B82F6',
      rgb: 'rgb(59, 130, 246)',
      hsl: 'hsl(217, 91%, 60%)',
      oklch: 'oklch(0.62 0.21 260)',
      tailwind: 'blue-500',
      property: 'background-color',
    },
  ],
  contrast: {
    ratio: 4.6,
    aa: true,
    aaLarge: true,
    aaa: false,
    level: 'AA',
    foreground: '#FFFFFF',
    background: '#3B82F6',
  },
  typography: [
    {
      fontFamily: 'Inter, sans-serif',
      fontSize: '14px',
      fontWeight: '600',
      lineHeight: '20px',
      letterSpacing: '0px',
      textAlign: 'center',
      color: '#FFFFFF',
    },
  ],
  assets: [],
  ancestors: [
    { tagName: 'section', className: 'hero', ancestorOffset: 2 },
    { tagName: 'div', className: 'actions', ancestorOffset: 1 },
  ],
}

const sampleReport: DesignSystemReport = {
  pageUrl: 'https://gripper.dev',
  pageTitle: 'Gripper',
  scannedElements: 142,
  score: 88,
  gridBase: '4px',
  colors: [
    {
      hex: '#3B82F6',
      rgb: 'rgb(59, 130, 246)',
      hsl: 'hsl(217, 91%, 60%)',
      oklch: 'oklch(0.62 0.21 260)',
      tailwind: 'blue-500',
      count: 14,
      role: 'brand',
    },
    {
      hex: '#FFFFFF',
      rgb: 'rgb(255, 255, 255)',
      hsl: 'hsl(0, 0%, 100%)',
      oklch: 'oklch(1 0 0)',
      tailwind: 'white',
      count: 32,
      role: 'surface',
    },
  ],
  fonts: [{ name: 'Inter', count: 48, isLoaded: true }],
  typeScale: [
    {
      fontFamily: 'Inter',
      fontSize: '24px',
      fontSizePx: 24,
      fontWeight: '700',
      lineHeight: '32px',
      count: 4,
    },
  ],
  radii: [{ value: '8px', px: 8, count: 12 }],
  spacings: [{ value: '16px', px: 16, count: 20 }],
  shadows: [{ value: '0 4px 12px rgba(0, 0, 0, 0.1)', count: 3 }],
  lintIssues: [
    {
      id: 'contrast-0',
      kind: 'contrast',
      severity: 'error',
      value: '2.1:1',
      detail: '#999999 on #FFFFFF',
      selector: 'p.muted-caption',
    },
  ],
  scannedAt: Date.now(),
}

describe('Batch 1 EN & ZH UI polish & interactions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each(['en', 'zh'] as const)(
    'renders PanelHeader cleanly in %s with tab switching and Copy for AI',
    async (locale) => {
      const t = getMessages(locale)
      const onViewChange = vi.fn()

      render(
        <PanelHeader
          activeView="element"
          onViewChange={onViewChange}
          elementInfo={sampleElement}
          liveEdits={{ padding: '12px 20px' }}
          locale={locale}
          theme="dark"
          t={t.sidepanel}
          tQuick={t.quickCard}
        />
      )

      expect(screen.getByRole('tab', { name: t.sidepanel.tabElement })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: t.sidepanel.tabDesignSystem })).toBeInTheDocument()
      expect(screen.getByText('#shadow')).toBeInTheDocument()
      expect(screen.getByText(/<UpgradeButton \/>/)).toBeInTheDocument()

      fireEvent.click(screen.getByRole('tab', { name: t.sidepanel.tabDesignSystem }))
      expect(onViewChange).toHaveBeenCalledWith('design-system')

      // Toggle inline preview drawer & verify hovering Fix tab updates live preview
      fireEvent.click(screen.getByLabelText(t.quickCard.aiTogglePreview))
      expect(screen.getByText(/~\d+ tokens/)).toBeInTheDocument()

      fireEvent.click(screen.getByText(t.quickCard.aiModeFix))
      expect(screen.getByText(t.quickCard.aiModeFixDesc)).toBeInTheDocument()
      fireEvent.click(screen.getByText(t.sidepanel.copyForAi))
      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
          expect.stringContaining(
            locale === 'zh'
              ? '期望样式改动（实时微调 Diff）'
              : 'Requested Visual Adjustments (Live Edit Diff)'
          )
        )
      })
    }
  )

  it.each(['en', 'zh'] as const)(
    'renders DesignSystemView cleanly in %s, switches export formats, and locates lint issues',
    (locale) => {
      const t = getMessages(locale)
      const onLocate = vi.fn()
      const onRescan = vi.fn()

      render(
        <DesignSystemView
          report={sampleReport}
          isScanning={false}
          locale={locale}
          colorFormat="HEX/HEXA"
          onColorFormatChange={vi.fn()}
          onRescan={onRescan}
          onLocateSelector={onLocate}
          t={t.designSystem}
          tSidepanel={t.sidepanel}
        />
      )

      expect(screen.getByText('88')).toBeInTheDocument()
      expect(screen.getByText(t.designSystem.lintKinds.contrast)).toBeInTheDocument()

      // Switch export format to DESIGN.md
      fireEvent.click(screen.getByText(t.designSystem.exportAiMd))
      expect(
        screen.getByText(locale === 'zh' ? /# 全站设计规范/ : /# Design System Specification/)
      ).toBeInTheDocument()

      // Locate lint issue in page
      fireEvent.click(screen.getByText(t.designSystem.locate))
      expect(onLocate).toHaveBeenCalledWith('p.muted-caption')
    }
  )

  it.each(['en', 'zh'] as const)(
    'renders QuickInspectorCard and BreadcrumbHud cleanly in %s',
    (locale) => {
      const t = getMessages(locale)
      const onCopyForAi = vi.fn()
      const onSelectAncestor = vi.fn()

      render(
        <>
          <QuickInspectorCard
            elementInfo={sampleElement}
            anchorRect={new DOMRect(40, 40, 120, 36)}
            theme="dark"
            locale={locale}
            liveEdits={{ padding: '12px 20px' }}
            aiMode="replicate"
            onAiModeChange={vi.fn()}
            onCopyForAi={onCopyForAi}
            t={t.quickCard}
            onClose={vi.fn()}
            onOpenSidePanel={vi.fn()}
            onScreenshot={vi.fn()}
            onCopySuccess={vi.fn()}
          />
          <BreadcrumbHud
            visible={true}
            elementInfo={sampleElement}
            theme="dark"
            onSelectAncestor={onSelectAncestor}
          />
          <Toast
            toast={{
              id: 1,
              message: t.screenshot.capturedToast,
              screenshot: { dataUrl: 'data:image/png;base64,AAA', filename: 'shot.png' },
            }}
            theme="dark"
            t={t.screenshot}
            onDismiss={vi.fn()}
          />
        </>
      )

      expect(screen.getByText(t.quickCard.aiModeReplicate)).toBeInTheDocument()
      expect(screen.getByText(t.quickCard.aiModeFix)).toBeInTheDocument()
      expect(screen.getByText(t.quickCard.aiModeSpec)).toBeInTheDocument()
      expect(screen.getByText(t.quickCard.copyAi)).toBeInTheDocument()
      expect(screen.getByText(t.quickCard.wheelTip)).toBeInTheDocument()

      // Clicking Fix tab opens side live prompt preview immediately with Fix description & Live Edit Diff
      fireEvent.click(screen.getByText(t.quickCard.aiModeFix))
      expect(screen.getByText(t.quickCard.aiPreviewHeader)).toBeInTheDocument()
      expect(screen.getByText(t.quickCard.aiModeFixDesc)).toBeInTheDocument()
      expect(
        screen.getByText(
          locale === 'zh'
            ? /### 期望样式改动（实时微调 Diff）/
            : /### Requested Visual Adjustments \(Live Edit Diff\)/
        )
      ).toBeInTheDocument()

      // Clicking Copy Prompt triggers copy
      fireEvent.click(screen.getByText(t.quickCard.copyAi))
      expect(onCopyForAi).toHaveBeenCalledWith('replicate')

      // Toast screenshot buttons enforce single-line nowrap
      const saveBtn = screen.getByText(t.screenshot.downloadPng).closest('button')
      expect(saveBtn?.style.whiteSpace).toBe('nowrap')

      // Click ancestor node inside BreadcrumbHud
      fireEvent.click(screen.getByText('div.actions'))
      expect(onSelectAncestor).toHaveBeenCalledWith(1)
    }
  )
})
