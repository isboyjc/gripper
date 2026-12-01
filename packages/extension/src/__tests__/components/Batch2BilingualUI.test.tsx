import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { A11yView } from '@/sidepanel/sections/A11yView'
import { PanelHeader } from '@/sidepanel/PanelHeader'
import { DesignOverlay } from '@/content/ui/DesignOverlay'
import { RulerGuides } from '@/content/ui/RulerGuides'
import { getMessages } from '@/i18n'
import type { A11yReport } from '@/types'

const sampleA11yReport: A11yReport = {
  pageUrl: 'https://gripper.dev',
  pageTitle: 'Gripper',
  scannedElements: 95,
  score: 82,
  counts: { error: 1, warning: 1, info: 0 },
  issues: [
    {
      id: 'a11y-0',
      ruleId: 'button-name',
      wcag: 'WCAG 4.1.2',
      severity: 'error',
      selector: 'button.close-btn',
      detail: 'button.close-btn',
      snippet: '<button class="close-btn"></button>',
    },
    {
      id: 'a11y-1',
      ruleId: 'tap-target',
      wcag: 'WCAG 2.5.8',
      severity: 'warning',
      selector: 'a.tiny-link',
      detail: '16×16px (< 24px)',
    },
  ],
  scannedAt: Date.now(),
}

describe('Batch 2 EN & ZH UI polish & interactions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each(['en', 'zh'] as const)(
    'renders A11yView cleanly in %s, filters issues, toggles pins, and copies localized AI fix prompt',
    async (locale) => {
      const t = getMessages(locale)
      const onTogglePins = vi.fn()
      const onLocate = vi.fn()

      render(
        <A11yView
          report={sampleA11yReport}
          isScanning={false}
          showPins={false}
          locale={locale}
          onRescan={vi.fn()}
          onTogglePins={onTogglePins}
          onLocateSelector={onLocate}
          t={t.a11y}
          tSidepanel={t.sidepanel}
        />
      )

      expect(screen.getByText('82')).toBeInTheDocument()
      expect(screen.getByText(new RegExp(t.a11y.rules.buttonName.title))).toBeInTheDocument()

      // Toggle on-page pins
      fireEvent.click(screen.getByText(t.a11y.showPins))
      expect(onTogglePins).toHaveBeenCalledTimes(1)

      // Filter to Errors only -> hides tap-target warning
      fireEvent.click(screen.getByText(`${t.a11y.filterError} (1)`))
      expect(screen.queryByText(new RegExp(t.a11y.rules.tapTarget.title))).not.toBeInTheDocument()

      // Locate & copy AI Fix prompt in active locale
      fireEvent.click(screen.getByText(t.a11y.locate))
      expect(onLocate).toHaveBeenCalledWith('button.close-btn')

      fireEvent.click(screen.getByText(t.a11y.copyFixPrompt))
      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
          expect.stringContaining(
            locale === 'zh' ? '无障碍问题修复上下文' : 'Accessibility Fix Context'
          )
        )
      })
    }
  )

  it.each(['en', 'zh'] as const)(
    'renders PanelHeader 3-tab switcher, DesignOverlay, and RulerGuides cleanly in %s',
    (locale) => {
      const t = getMessages(locale)
      const onViewChange = vi.fn()
      const onCloseOverlay = vi.fn()

      render(
        <>
          <PanelHeader
            activeView="element"
            onViewChange={onViewChange}
            elementInfo={null}
            locale={locale}
            t={t.sidepanel}
            tQuick={t.quickCard}
          />
          <DesignOverlay
            isActive={true}
            theme="dark"
            t={t.designOverlay}
            onClose={onCloseOverlay}
          />
          <RulerGuides isActive={true} theme="dark" t={t.ruler} />
        </>
      )

      // 3-tab switcher in SidePanel
      expect(screen.getByText(t.sidepanel.tabElement)).toBeInTheDocument()
      expect(screen.getByText(t.sidepanel.tabDesignSystem)).toBeInTheDocument()
      expect(screen.getByText(t.sidepanel.tabA11y)).toBeInTheDocument()
      fireEvent.click(screen.getByText(t.sidepanel.tabA11y))
      expect(onViewChange).toHaveBeenCalledWith('a11y')

      // DesignOverlay empty paste/drop prompt
      expect(screen.getByText(t.designOverlay.title)).toBeInTheDocument()
      expect(screen.getByText(t.designOverlay.dropTitle)).toBeInTheDocument()
      fireEvent.click(screen.getByLabelText('Close Design Overlay'))
      expect(onCloseOverlay).toHaveBeenCalledTimes(1)

      // RulerGuides clear corner button
      expect(screen.getByLabelText(t.ruler.clearGuides)).toBeInTheDocument()
    }
  )
})
