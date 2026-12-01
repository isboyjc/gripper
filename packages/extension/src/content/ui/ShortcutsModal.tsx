import { X, Keyboard } from 'lucide-react'
import type { I18nMessages } from '@/i18n'

interface ShortcutsModalProps {
  isOpen: boolean
  theme: 'light' | 'dark'
  t: I18nMessages
  onClose: () => void
}

export function ShortcutsModal({ isOpen, theme, t, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null

  const isDark = theme === 'dark'
  const bg = isDark ? 'rgba(20, 20, 24, 0.98)' : 'rgba(255, 255, 255, 0.98)'
  const surface = isDark ? 'rgba(39, 39, 42, 0.7)' : 'rgba(244, 244, 245, 0.9)'
  const border = isDark ? 'rgba(63, 63, 70, 0.7)' : 'rgba(228, 228, 231, 0.95)'
  const text = isDark ? '#fafafa' : '#09090b'
  const muted = isDark ? '#a1a1aa' : '#71717a'

  const items: Array<{ key: string; label: string }> = [
    { key: 'Alt+Shift+G', label: t.shortcutsModal.globalToggle },
    { key: 'Alt+Scroll', label: t.shortcutsModal.wheelTraverse },
    { key: 'V', label: t.toolbar.inspector },
    { key: 'Shift+A', label: t.shortcutsModal.copyForAi },
    { key: 'A', label: t.toolbar.inspectAll },
    { key: 'F', label: t.toolbar.search },
    { key: 'I', label: t.toolbar.eyedropper },
    { key: 'Tab / Space', label: t.shortcutsModal.cycleColorFormat },
    { key: 'C', label: t.toolbar.screenshot },
    { key: 'Shift+C', label: t.toolbar.regionScreenshot },
    { key: 'Shift+S', label: t.toolbar.fullScreenshot },
    { key: 'G', label: t.toolbar.layoutVisualizer },
    { key: 'Shift+M', label: t.toolbar.rulerGuides },
    { key: 'Shift+D', label: t.toolbar.designOverlay },
    { key: 'S', label: t.toolbar.sidepanel },
    { key: '↑ / ↓', label: `${t.toolbar.selectParent} / ${t.toolbar.selectChild}` },
    { key: 'P', label: `${t.toolbar.pause} / ${t.toolbar.resume}` },
    { key: '?', label: t.toolbar.shortcuts },
    { key: 'Esc', label: t.shortcutsModal.progressiveEsc },
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.shortcutsModal.title}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        pointerEvents: 'auto',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '500px',
          backgroundColor: bg,
          color: text,
          border: `1px solid ${border}`,
          borderRadius: '14px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 16px',
            borderBottom: `1px solid ${border}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <Keyboard size={16} style={{ color: '#3b82f6', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '14px', fontWeight: 700 }}>{t.shortcutsModal.title}</div>
              <div style={{ fontSize: '11px', color: muted }}>{t.shortcutsModal.subtitle}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: '28px',
              height: '28px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '7px',
              border: 'none',
              background: 'transparent',
              color: muted,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={15} />
          </button>
        </div>

        <div
          style={{
            padding: '12px 16px 16px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            maxHeight: '70vh',
            overflowY: 'auto',
          }}
        >
          {items.map((item) => (
            <div
              key={item.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '7px 10px',
                borderRadius: '8px',
                border: `1px solid ${border}`,
                backgroundColor: surface,
                minWidth: 0,
              }}
            >
              <span
                style={{
                  fontSize: '11.5px',
                  color: text,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={item.label}
              >
                {item.label}
              </span>
              <kbd
                style={{
                  flexShrink: 0,
                  padding: '2px 6px',
                  borderRadius: '5px',
                  border: `1px solid ${border}`,
                  backgroundColor: isDark ? '#18181b' : '#ffffff',
                  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                  fontSize: '10px',
                  fontWeight: 700,
                  color: '#3b82f6',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
